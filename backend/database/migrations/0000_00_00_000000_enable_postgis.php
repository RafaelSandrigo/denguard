<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// A extensão é criada pelo superusuário em docker/postgres/init (o papel da aplicação não tem
// permissão para isso). Aqui ela só é garantida em ambientes onde o usuário pode criá-la (ex.: CI).
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('CREATE EXTENSION IF NOT EXISTS postgis');
    }

    public function down(): void
    {
        // Não remove a extensão: outras tabelas e o banco de testes dependem dela.
    }
};
