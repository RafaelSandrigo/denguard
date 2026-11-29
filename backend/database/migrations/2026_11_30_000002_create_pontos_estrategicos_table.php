<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE TABLE pontos_estrategicos (
    id            BIGSERIAL PRIMARY KEY,
    cnpj          CHAR(14),
    nome          TEXT NOT NULL,
    cnae          CHAR(7),
    categoria     TEXT NOT NULL CHECK (categoria IN ('borracharia','lava_rapido','pneus','desmanche','sucata_reciclagem','cemiterio','outro')),
    origem        TEXT NOT NULL CHECK (origem IN ('cnpj','manual','osm')),
    endereco      TEXT,
    geom          geometry(Point, 4326) NOT NULL,
    precisao_geo  TEXT NOT NULL CHECK (precisao_geo IN ('endereco','rua','cep','manual')),
    cd_setor      VARCHAR(16) REFERENCES setores(cd_setor),
    ativo         BOOLEAN NOT NULL DEFAULT true,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (cnpj)
)
SQL);

        DB::statement(<<<'SQL'
CREATE INDEX pontos_estrategicos_geom_idx ON pontos_estrategicos USING GIST (geom)
SQL);

        DB::statement(<<<'SQL'
CREATE INDEX pontos_estrategicos_setor_idx ON pontos_estrategicos (cd_setor)
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DROP TABLE IF EXISTS pontos_estrategicos
SQL);
    }
};
