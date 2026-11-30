<?php

namespace App\Http\Controllers;

use App\Exceptions\ContractErrorRenderer;
use App\Http\Resources\AlertaResource;
use App\Models\AlertaAtual;
use App\Models\AlertaCidade;
use App\Models\ClimaPrevisao;
use Carbon\CarbonImmutable;
use Illuminate\Container\Attributes\Config;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlertaController extends Controller
{
    private const SEMANAS_DE_HISTORICO = 12;

    public function __construct(
        private readonly ContractErrorRenderer $errors,
        #[Config('denguard.municipio.geocode')] private readonly string $geocode,
        #[Config('denguard.municipio.timezone')] private readonly string $timezone,
    ) {}

    /**
     * Devolve o alerta de dengue mais recente do município, as 12 semanas anteriores e a previsão de hoje em diante.
     *
     * Exemplo: GET /api/v1/alerta -> {"geocode":"3506508","se":202647,"tendencia":"subindo","historico":[...],"previsao":[...]}
     */
    public function __invoke(Request $request): JsonResponse
    {
        $alerta = AlertaAtual::query()->find($this->geocode);

        if ($alerta === null) {
            return $this->errors->notFound("Nenhum alerta carregado para o município {$this->geocode}.");
        }

        $historico = AlertaCidade::query()->weeksBefore($this->geocode, $alerta->se)->limit(self::SEMANAS_DE_HISTORICO)->get();
        $previsao = ClimaPrevisao::query()->fromDay($this->geocode, CarbonImmutable::now($this->timezone)->toDateString())->get();

        return $this->contractJson((new AlertaResource($alerta, $historico, $previsao))->resolve($request));
    }
}
