<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE OR REPLACE VIEW alerta_atual AS
WITH ordenado AS (
    SELECT a.geocode,
           a.municipio,
           a.se,
           a.data_ini_se,
           a.nivel,
           a.casos,
           a.casos_est,
           a.rt,
           LEAD(a.rt) OVER (PARTITION BY a.geocode ORDER BY a.se DESC) AS rt_anterior,
           ROW_NUMBER() OVER (PARTITION BY a.geocode ORDER BY a.se DESC) AS posicao
    FROM alertas_cidade a
)
SELECT geocode,
       municipio,
       se,
       data_ini_se,
       nivel,
       casos,
       casos_est,
       rt,
       CASE
           WHEN rt > 1 AND rt_anterior > 1 THEN 'subindo'
           WHEN rt < 1 AND rt_anterior < 1 THEN 'caindo'
           ELSE 'estavel'
       END AS tendencia
FROM ordenado
WHERE posicao = 1
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DROP VIEW IF EXISTS alerta_atual
SQL);
    }
};
