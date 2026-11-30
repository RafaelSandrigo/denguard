<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Denuncia extends Model
{
    protected $table = 'denuncias';

    public $timestamps = false;

    protected $fillable = ['cd_setor', 'geom', 'descricao', 'foto_path', 'status', 'origem', 'criado_em'];

    /**
     * Tipos das colunas da denúncia.
     *
     * Exemplo: Denuncia::query()->first()->criado_em->toIso8601ZuluString() // "2026-11-29T18:30:00Z"
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['criado_em' => 'immutable_datetime'];
    }

    /**
     * Inclui a geometria do ponto em GeoJSON, com 6 casas decimais, no atributo geometry_geojson.
     *
     * Exemplo: Denuncia::query()->withGeometry()->first()->geometry_geojson
     */
    #[Scope]
    protected function withGeometry(Builder $query): void
    {
        $query->select('denuncias.*')->selectRaw('ST_AsGeoJSON(denuncias.geom, 6) AS geometry_geojson');
    }

    /**
     * Filtra pelo status (pendente ou vistoriada); com null não filtra.
     *
     * Exemplo: Denuncia::query()->filterStatus('pendente')->get()
     */
    #[Scope]
    protected function filterStatus(Builder $query, ?string $status): void
    {
        if ($status === null) {
            return;
        }

        $query->where('denuncias.status', $status);
    }

    /**
     * Restringe às denúncias ainda não atendidas por uma visita.
     *
     * Exemplo: Denuncia::query()->pendente()->whereKey(7)->update([...])
     */
    #[Scope]
    protected function pendente(Builder $query): void
    {
        $query->where('status', 'pendente');
    }
}
