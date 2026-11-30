<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class PrioridadeSetor extends Model
{
    protected $table = 'prioridade_setor';

    protected $primaryKey = 'cd_setor';

    protected $keyType = 'string';

    public $incrementing = false;

    public $timestamps = false;

    /**
     * Converte os NUMERIC da view, que o driver do Postgres devolve como string, nos tipos do contrato da API.
     *
     * Exemplo: PrioridadeSetor::query()->first()->prioridade // 0.84
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'domicilios' => 'integer',
            'risco_estrutural' => 'float',
            'imoveis_trabalhados_30d' => 'integer',
            'imoveis_com_foco_30d' => 'integer',
            'cobertura_30d' => 'float',
            'indice_foco_30d' => 'float',
            'foco_estimado' => 'boolean',
            'pe_total' => 'integer',
            'pe_vencidos' => 'integer',
            'denuncias_pendentes' => 'integer',
            'c_risco' => 'float',
            'c_sem_cobertura' => 'float',
            'c_foco' => 'float',
            'c_pe' => 'float',
            'prioridade' => 'float',
            'ponto_cego' => 'boolean',
            'ranking' => 'integer',
        ];
    }

    /**
     * Inclui a geometria do setor em GeoJSON, com 6 casas decimais, no atributo geometry_geojson.
     *
     * Exemplo: PrioridadeSetor::query()->withGeometry()->first()->geometry_geojson
     */
    #[Scope]
    protected function withGeometry(Builder $query): void
    {
        $query->join('setores', 'setores.cd_setor', '=', 'prioridade_setor.cd_setor')
            ->select('prioridade_setor.*')
            ->selectRaw('ST_AsGeoJSON(setores.geom, 6) AS geometry_geojson');
    }

    /**
     * Ordena pelo ranking da view; no empate, pelo código do setor, para a ordem ser estável.
     *
     * Exemplo: PrioridadeSetor::query()->orderedByRanking()->get()
     */
    #[Scope]
    protected function orderedByRanking(Builder $query): void
    {
        $query->orderBy('prioridade_setor.ranking')->orderBy('prioridade_setor.cd_setor');
    }

    /**
     * Filtra os pontos cegos e ordena do maior risco estrutural ao menor; no empate, pelo código do setor.
     *
     * Exemplo: PrioridadeSetor::query()->blindSpots()->get()
     */
    #[Scope]
    protected function blindSpots(Builder $query): void
    {
        $query->where('prioridade_setor.ponto_cego', true)
            ->orderByDesc('prioridade_setor.risco_estrutural')
            ->orderBy('prioridade_setor.cd_setor');
    }
}
