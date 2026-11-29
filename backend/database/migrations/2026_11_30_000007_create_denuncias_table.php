<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE TABLE denuncias (
    id           BIGSERIAL PRIMARY KEY,
    cd_setor     VARCHAR(16) REFERENCES setores(cd_setor),
    geom         geometry(Point, 4326) NOT NULL,
    descricao    TEXT,
    foto_path    TEXT,
    status       TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','vistoriada')),
    visita_id    BIGINT REFERENCES visitas(id),
    origem       TEXT NOT NULL CHECK (origem IN ('cidadao','simulado')),
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
)
SQL);

        DB::statement(<<<'SQL'
CREATE INDEX denuncias_setor_status_idx ON denuncias (cd_setor, status)
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DROP TABLE IF EXISTS denuncias
SQL);
    }
};
