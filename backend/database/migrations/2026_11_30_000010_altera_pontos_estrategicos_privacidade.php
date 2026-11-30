<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
ALTER TABLE pontos_estrategicos
    DROP COLUMN cnpj,
    ADD COLUMN id_externo CHAR(64) NOT NULL,
    ADD COLUMN mei BOOLEAN NOT NULL DEFAULT false,
    ALTER COLUMN geom DROP NOT NULL,
    ADD CONSTRAINT pontos_estrategicos_id_externo_key UNIQUE (id_externo)
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
ALTER TABLE pontos_estrategicos
    DROP CONSTRAINT pontos_estrategicos_id_externo_key,
    DROP COLUMN id_externo,
    DROP COLUMN mei,
    ALTER COLUMN geom SET NOT NULL,
    ADD COLUMN cnpj CHAR(14),
    ADD CONSTRAINT pontos_estrategicos_cnpj_key UNIQUE (cnpj)
SQL);
    }
};
