<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AlertaAtual extends Model
{
    protected $table = 'alerta_atual';

    protected $primaryKey = 'geocode';

    protected $keyType = 'string';

    public $incrementing = false;

    public $timestamps = false;

    /**
     * Converte os NUMERIC da view alerta_atual nos tipos do contrato de GET /alerta.
     *
     * Exemplo: AlertaAtual::query()->find('3506508')->rt // 1.2
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'se' => 'integer',
            'nivel' => 'integer',
            'casos' => 'integer',
            'casos_est' => 'float',
            'rt' => 'float',
        ];
    }
}
