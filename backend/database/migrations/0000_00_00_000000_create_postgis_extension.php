<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
CREATE EXTENSION IF NOT EXISTS postgis
SQL);
    }

    public function down(): void
    {
        DB::statement(<<<'SQL'
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_extension
        WHERE extname = 'postgis' AND pg_has_role(current_user, extowner, 'MEMBER')
    ) THEN
        DROP EXTENSION postgis;
    END IF;
END
$$
SQL);
    }
};
