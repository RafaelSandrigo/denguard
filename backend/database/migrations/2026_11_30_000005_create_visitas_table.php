<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE TABLE visitas (
    id                    BIGSERIAL PRIMARY KEY,
    cd_setor              VARCHAR(16) NOT NULL REFERENCES setores(cd_setor),
    ponto_estrategico_id  BIGINT REFERENCES pontos_estrategicos(id),
    tipo_imovel           TEXT NOT NULL CHECK (tipo_imovel IN ('residencia','comercio','terreno_baldio','ponto_estrategico','outro')),
    situacao              TEXT NOT NULL CHECK (situacao IN ('trabalhado','fechado','recusado')),
    tem_foco              BOOLEAN NOT NULL DEFAULT false,
    agente                TEXT NOT NULL,
    geom                  geometry(Point, 4326) NOT NULL,
    visitado_em           TIMESTAMPTZ NOT NULL,
    origem                TEXT NOT NULL CHECK (origem IN ('campo','simulado')),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (situacao = 'trabalhado' OR tem_foco = false),
    CHECK (tipo_imovel <> 'ponto_estrategico' OR ponto_estrategico_id IS NOT NULL)
)
SQL);

        DB::statement(<<<'SQL'
CREATE INDEX visitas_setor_data_idx ON visitas (cd_setor, visitado_em)
SQL);

        DB::statement(<<<'SQL'
CREATE INDEX visitas_pe_idx ON visitas (ponto_estrategico_id, visitado_em)
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DROP TABLE IF EXISTS visitas
SQL);
    }
};
