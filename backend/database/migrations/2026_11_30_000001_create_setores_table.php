<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE TABLE setores (
    cd_setor            VARCHAR(16) PRIMARY KEY,
    rotulo              TEXT NOT NULL,
    bairro              TEXT,
    geom                geometry(MultiPolygon, 4326) NOT NULL,
    domicilios          INTEGER NOT NULL CHECK (domicilios >= 0),
    populacao           INTEGER CHECK (populacao >= 0),
    area_km2            NUMERIC(10,4) NOT NULL CHECK (area_km2 > 0),
    pct_agua_inadequada NUMERIC(5,4) NOT NULL CHECK (pct_agua_inadequada BETWEEN 0 AND 1),
    pct_lixo_sem_coleta NUMERIC(5,4) NOT NULL CHECK (pct_lixo_sem_coleta BETWEEN 0 AND 1),
    densidade_hab_km2   NUMERIC(12,2) NOT NULL CHECK (densidade_hab_km2 >= 0),
    risco_estrutural    NUMERIC(5,4) NOT NULL CHECK (risco_estrutural BETWEEN 0 AND 1),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
)
SQL);

        DB::statement(<<<'SQL'
CREATE INDEX setores_geom_idx ON setores USING GIST (geom)
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DROP TABLE IF EXISTS setores
SQL);
    }
};
