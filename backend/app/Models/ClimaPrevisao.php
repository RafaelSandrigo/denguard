<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class ClimaPrevisao extends Model
{
    protected $table = 'clima_previsao';

    public $incrementing = false;

    public $timestamps = false;

    /**
     * Converte os NUMERIC de clima_previsao nos tipos do contrato.
     *
     * Exemplo: ClimaPrevisao::query()->first()->temp_max // 33.5
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'temp_min' => 'float',
            'temp_max' => 'float',
            'precip_mm' => 'float',
        ];
    }

    /**
     * Previsão do município a partir do dia informado (inclusive), em ordem de data.
     *
     * Exemplo: ClimaPrevisao::query()->fromDay('3506508', '2026-11-30')->get()
     */
    #[Scope]
    protected function fromDay(Builder $query, string $geocode, string $dia): void
    {
        $query->where('geocode', $geocode)->where('data', '>=', $dia)->orderBy('data');
    }
}
