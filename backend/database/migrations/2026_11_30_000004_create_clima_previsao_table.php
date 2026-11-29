<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE TABLE clima_previsao (
    geocode       CHAR(7) NOT NULL,
    data          DATE NOT NULL,
    temp_min      NUMERIC(5,2),
    temp_max      NUMERIC(5,2),
    precip_mm     NUMERIC(7,2),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (geocode, data)
)
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DROP TABLE IF EXISTS clima_previsao
SQL);
    }
};
