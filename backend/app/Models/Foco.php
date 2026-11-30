<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Foco extends Model
{
    protected $table = 'focos';

    public $timestamps = false;

    protected $fillable = ['tipo_deposito', 'quantidade', 'foto_path'];

    /**
     * Tipos das colunas do foco.
     *
     * Exemplo: Foco::query()->first()->quantidade // 3
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['quantidade' => 'integer'];
    }
}
