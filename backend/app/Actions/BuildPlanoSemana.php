<?php

namespace App\Actions;

use App\Models\AlertaAtual;
use App\Models\PontoEstrategico;
use App\Models\PrioridadeSetor;
use App\Queries\DataReferenciaQuery;
use App\Services\SetorPoint;
use App\Services\SetorProximityGrouper;
use Carbon\CarbonImmutable;
use Illuminate\Container\Attributes\Config;
use Illuminate\Database\Eloquent\Collection;

/**
 * Monta o plano da semana por template a partir da view prioridade_setor, sem IA: primeiro escolhe os setores
 * pelo ranking, depois os divide entre as equipes por proximidade.
 */
class BuildPlanoSemana
{
    private const URGENCIA_POR_NIVEL = [1 => 'baixa', 2 => 'moderada', 3 => 'alta', 4 => 'critica'];

    private const SETOR_FIELDS = ['cd_setor', 'rotulo', 'prioridade', 'motivos'];

    public function __construct(
        private readonly DataReferenciaQuery $dataReferencia,
        private readonly SetorProximityGrouper $grouper,
        #[Config('denguard.municipio.geocode')] private readonly string $geocode,
        #[Config('denguard.plano_semana.agentes_por_equipe')] private readonly int $agentesPorEquipe,
    ) {}

    /**
     * Devolve o corpo de GET /plano-semana para o número de equipes e de setores por equipe pedido.
     *
     * Exemplo: $build->handle(4, 4) // ['data_referencia' => '...', 'semana' => 202647, 'equipes' => [...], ...]
     *
     * @return array<string, mixed>
     */
    public function handle(int $equipes, int $setoresPorEquipe): array
    {
        $dataReferencia = $this->dataReferencia->current();
        $setores = PrioridadeSetor::query()->withRepresentativePoint()->orderedByRanking()->limit($equipes * $setoresPorEquipe)->get();
        $alerta = AlertaAtual::query()->find($this->geocode);

        return [
            'data_referencia' => $dataReferencia->toIso8601ZuluString(),
            'semana' => $alerta?->se,
            'agentes_por_equipe' => $this->agentesPorEquipe,
            'alerta' => $alerta?->only(['nivel', 'tendencia']),
            'urgencia' => $alerta === null ? null : self::URGENCIA_POR_NIVEL[$alerta->nivel],
            'equipes' => $this->equipes($setores, $setoresPorEquipe),
            'pontos_estrategicos_vencidos' => $this->pontosVencidos($dataReferencia, $setores->modelKeys()),
            // A view já conta as denúncias pendentes por setor; basta somar as dos setores escolhidos.
            'denuncias_pendentes' => (int) $setores->sum('denuncias_pendentes'),
        ];
    }

    /**
     * @param  Collection<int, PrioridadeSetor>  $setores
     * @return list<array{equipe: int, setores: list<array<string, mixed>>}>
     */
    private function equipes(Collection $setores, int $setoresPorEquipe): array
    {
        $points = $setores->map(fn (PrioridadeSetor $setor): SetorPoint => new SetorPoint($setor->cd_setor, $setor->ponto_lon, $setor->ponto_lat));
        $porCodigo = $setores->keyBy('cd_setor');
        $grupos = $this->grouper->group($points->values()->all(), $setoresPorEquipe);

        return array_map(fn (array $grupo, int $indice): array => [
            'equipe' => $indice + 1,
            'setores' => array_map(fn (string $cdSetor): array => $porCodigo[$cdSetor]->only(self::SETOR_FIELDS), $grupo),
        ], $grupos, array_keys($grupos));
    }

    /**
     * @param  list<string>  $cdSetores
     * @return list<array<string, mixed>>
     */
    private function pontosVencidos(CarbonImmutable $dataReferencia, array $cdSetores): array
    {
        return PontoEstrategico::query()
            ->visibleOnMap()
            ->withVistoria($dataReferencia)
            ->filterVencido($dataReferencia, true)
            ->whereIn('pontos_estrategicos.cd_setor', $cdSetores)
            ->mostOverdueFirst()
            ->get()
            // O cd_setor permite ao cliente pôr cada ponto na equipe certa sem depender de GET /pontos-estrategicos.
            ->map->only(['id', 'nome', 'cd_setor', 'dias_sem_vistoria'])
            ->all();
    }
}
