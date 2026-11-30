<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class AlertaCidade extends Model
{
    protected $table = 'alertas_cidade';

    public $incrementing = false;

    public $timestamps = false;

    /**
     * Converte os NUMERIC de alertas_cidade nos tipos do contrato.
     *
     * Exemplo: AlertaCidade::query()->first()->casos_est // 12.5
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

    /**
     * Semanas do município anteriores à semana informada, da mais recente para a mais antiga.
     *
     * Exemplo: AlertaCidade::query()->weeksBefore('3506508', 202647)->limit(12)->get()
     */
    #[Scope]
    protected function weeksBefore(Builder $query, string $geocode, int $se): void
    {
        $query->where('geocode', $geocode)->where('se', '<', $se)->orderByDesc('se');
    }
}
