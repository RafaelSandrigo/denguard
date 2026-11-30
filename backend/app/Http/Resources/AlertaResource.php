<?php

namespace App\Http\Resources;

use App\Models\AlertaAtual;
use App\Models\AlertaCidade;
use App\Models\ClimaPrevisao;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property AlertaAtual $resource
 */
class AlertaResource extends JsonResource
{
    /** @var list<string> */
    public const ALERTA_FIELDS = ['geocode', 'municipio', 'se', 'data_ini_se', 'nivel', 'casos_est', 'rt', 'tendencia'];

    /** @var list<string> */
    public const HISTORICO_FIELDS = ['se', 'casos_est', 'nivel'];

    /** @var list<string> */
    public const PREVISAO_FIELDS = ['data', 'temp_min', 'temp_max', 'precip_mm'];

    /**
     * @param  Collection<int, AlertaCidade>  $historico
     * @param  Collection<int, ClimaPrevisao>  $previsao
     */
    public function __construct(AlertaAtual $alerta, private readonly Collection $historico, private readonly Collection $previsao)
    {
        parent::__construct($alerta);
    }

    /**
     * Formata o alerta atual com o histórico e a previsão do tempo, como em GET /alerta do contrato.
     *
     * Exemplo: (new AlertaResource($alerta, $historico, $previsao))->resolve() // ['geocode' => '3506508', ...]
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...$this->resource->only(self::ALERTA_FIELDS),
            'historico' => $this->historico->map->only(self::HISTORICO_FIELDS)->all(),
            'previsao' => $this->previsao->map->only(self::PREVISAO_FIELDS)->all(),
        ];
    }
}
