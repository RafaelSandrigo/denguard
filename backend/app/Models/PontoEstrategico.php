<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Query\Builder as QueryBuilder;

class PontoEstrategico extends Model
{
    public const DIAS_PARA_VENCER = 15;

    private const VENCIDO_SQL = '(ultima_visita_pe.ultima_visita IS NULL'
        .' OR ultima_visita_pe.ultima_visita < ?::timestamptz - make_interval(days => '.self::DIAS_PARA_VENCER.'))';

    private const DIAS_SEM_VISTORIA_SQL = 'FLOOR(EXTRACT(EPOCH FROM ('
        .'GREATEST(?::timestamptz, ultima_visita_pe.ultima_visita) - ultima_visita_pe.ultima_visita)) / 86400)::integer';

    protected $table = 'pontos_estrategicos';

    public $timestamps = false;

    protected $hidden = ['id_externo'];

    /**
     * Tipos do contrato para as colunas calculadas por withVistoria.
     *
     * Exemplo: PontoEstrategico::query()->withVistoria($dataReferencia)->first()->vencido // true
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'mei' => 'boolean',
            'ativo' => 'boolean',
            'dias_sem_vistoria' => 'integer',
            'vencido' => 'boolean',
        ];
    }

    /**
     * Restringe aos pontos que podem aparecer no mapa: ativos e sem MEI (MEI não tem endereço, por privacidade).
     *
     * Exemplo: PontoEstrategico::query()->visibleOnMap()->get()
     */
    #[Scope]
    protected function visibleOnMap(Builder $query): void
    {
        $query->where('pontos_estrategicos.ativo', true)->where('pontos_estrategicos.mei', false);
    }

    /**
     * Inclui geometria GeoJSON (6 casas), ultima_visita, dias_sem_vistoria e vencido em relação à data de referência.
     *
     * Exemplo: PontoEstrategico::query()->withVistoria($dataReferenciaQuery->current())->get()
     */
    #[Scope]
    protected function withVistoria(Builder $query, CarbonImmutable $dataReferencia): void
    {
        $referencia = self::sqlTimestamp($dataReferencia);

        $query->leftJoinSub(self::ultimaVisitaQuery($query->getQuery()->newQuery()), 'ultima_visita_pe', 'ultima_visita_pe.ponto_estrategico_id', '=', 'pontos_estrategicos.id')
            ->select('pontos_estrategicos.*', 'ultima_visita_pe.ultima_visita')
            ->selectRaw('ST_AsGeoJSON(pontos_estrategicos.geom, 6) AS geometry_geojson')
            ->selectRaw(self::DIAS_SEM_VISTORIA_SQL.' AS dias_sem_vistoria', [$referencia])
            ->selectRaw(self::VENCIDO_SQL.' AS vencido', [$referencia]);
    }

    /**
     * Filtra por vencido (true ou false); com null não filtra. Exige withVistoria com a mesma data de referência.
     *
     * Exemplo: PontoEstrategico::query()->withVistoria($dataReferencia)->filterVencido($dataReferencia, true)
     */
    #[Scope]
    protected function filterVencido(Builder $query, CarbonImmutable $dataReferencia, ?bool $vencido): void
    {
        if ($vencido === null) {
            return;
        }

        $condition = $vencido ? self::VENCIDO_SQL : 'NOT '.self::VENCIDO_SQL;
        $query->whereRaw($condition, [self::sqlTimestamp($dataReferencia)]);
    }

    /**
     * Ordena do mais atrasado ao menos atrasado: nunca visitados primeiro, depois dias_sem_vistoria desc; empate
     * por id. Exige withVistoria, que calcula dias_sem_vistoria.
     *
     * Exemplo: PontoEstrategico::query()->withVistoria($dataReferencia)->mostOverdueFirst()->get()
     */
    #[Scope]
    protected function mostOverdueFirst(Builder $query): void
    {
        $query->orderByRaw('dias_sem_vistoria DESC NULLS FIRST')->orderBy('pontos_estrategicos.id');
    }

    private static function ultimaVisitaQuery(QueryBuilder $visitas): QueryBuilder
    {
        return $visitas->from('visitas')
            ->select('ponto_estrategico_id')
            ->selectRaw('MAX(visitado_em) AS ultima_visita')
            ->whereNotNull('ponto_estrategico_id')
            ->groupBy('ponto_estrategico_id');
    }

    private static function sqlTimestamp(CarbonImmutable $moment): string
    {
        return $moment->utc()->format('Y-m-d H:i:s.uP');
    }
}
