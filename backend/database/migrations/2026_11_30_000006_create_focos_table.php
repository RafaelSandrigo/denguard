<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE TABLE focos (
    id             BIGSERIAL PRIMARY KEY,
    visita_id      BIGINT NOT NULL REFERENCES visitas(id) ON DELETE CASCADE,
    tipo_deposito  TEXT NOT NULL CHECK (tipo_deposito IN ('A1','A2','B','C','D1','D2','E')),
    quantidade     INTEGER NOT NULL DEFAULT 1 CHECK (quantidade > 0),
    foto_path      TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
)
SQL);

        DB::statement(<<<'SQL'
CREATE INDEX focos_visita_idx ON focos (visita_id)
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DROP TABLE IF EXISTS focos
SQL);
    }
};
