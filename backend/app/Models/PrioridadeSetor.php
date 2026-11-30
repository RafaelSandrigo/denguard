<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

class PrioridadeSetor extends Model
{
    protected $table = 'prioridade_setor';

    protected $primaryKey = 'cd_setor';

    protected $keyType = 'string';

    public $incrementing = false;

    public $timestamps = false;

    /**
     * Toda consulta traz as colunas da view e os motivos (text[]) em JSON, em motivos_json; sem isso o PDO devolve {"..."}.
     *
     * Exemplo: PrioridadeSetor::query()->get() // select prioridade_setor.*, array_to_json(...) AS motivos_json
     */
    protected static function booted(): void
    {
        static::addGlobalScope('motivos_json', function (Builder $query): void {
            $query->addSelect('prioridade_setor.*')
                ->selectRaw('array_to_json(prioridade_setor.motivos) AS motivos_json');
        });
    }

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
            'motivos_json' => 'array',
            'ponto_lon' => 'float',
            'ponto_lat' => 'float',
        ];
    }

    /**
     * Motivos da prioridade como lista de strings, lidos do motivos_json que o escopo global seleciona.
     *
     * Exemplo: PrioridadeSetor::query()->first()->motivos // ['risco estrutural alto (0,90)', 'ponto cego']
     *
     * @return Attribute<list<string>, never>
     */
    protected function motivos(): Attribute
    {
        return Attribute::get(fn (): array => $this->motivos_json);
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
            ->selectRaw('ST_AsGeoJSON(setores.geom, 6) AS geometry_geojson');
    }

    /**
     * Inclui um ponto dentro do setor (ST_PointOnSurface, que nunca cai fora do polígono, ao contrário do
     * centróide) nos atributos ponto_lon e ponto_lat.
     *
     * Exemplo: PrioridadeSetor::query()->withRepresentativePoint()->first()->ponto_lon // -50.345
     */
    #[Scope]
    protected function withRepresentativePoint(Builder $query): void
    {
        $query->join('setores AS setor_ponto', 'setor_ponto.cd_setor', '=', 'prioridade_setor.cd_setor')
            ->selectRaw('ST_X(ST_PointOnSurface(setor_ponto.geom)) AS ponto_lon')
            ->selectRaw('ST_Y(ST_PointOnSurface(setor_ponto.geom)) AS ponto_lat');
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
