<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE TABLE alertas_cidade (
    geocode       CHAR(7) NOT NULL,
    municipio     TEXT NOT NULL,
    se            INTEGER NOT NULL,
    data_ini_se   DATE NOT NULL,
    nivel         SMALLINT NOT NULL CHECK (nivel BETWEEN 1 AND 4),
    casos         INTEGER,
    casos_est     NUMERIC(12,2),
    rt            NUMERIC(8,4),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (geocode, se)
)
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DROP TABLE IF EXISTS alertas_cidade
SQL);
    }
};
