<?php

namespace App\Http\Controllers;

use App\Http\Requests\PontoEstrategicoIndexRequest;
use App\Http\Resources\PontoEstrategicoFeatureResource;
use App\Models\PontoEstrategico;
use App\Queries\DataReferenciaQuery;
use Illuminate\Http\JsonResponse;

class PontoEstrategicoController extends Controller
{
    public function __construct(private readonly DataReferenciaQuery $dataReferencia) {}

    /**
     * Lista os pontos estratégicos ativos e sem MEI como FeatureCollection GeoJSON, com a situação de vistoria.
     *
     * Exemplo: GET /api/v1/pontos-estrategicos?vencidos=true -> {"type":"FeatureCollection","data_referencia":"...","features":[...]}
     */
    public function __invoke(PontoEstrategicoIndexRequest $request): JsonResponse
    {
        $dataReferencia = $this->dataReferencia->current();
        $pontos = PontoEstrategico::query()
            ->visibleOnMap()
            ->withVistoria($dataReferencia)
            ->filterVencido($dataReferencia, $request->vencidos())
            ->orderBy('pontos_estrategicos.id')
            ->get();

        return $this->contractJson([
            'type' => 'FeatureCollection',
            'data_referencia' => $dataReferencia->toIso8601ZuluString(),
            'features' => PontoEstrategicoFeatureResource::collection($pontos)->resolve($request),
        ]);
    }
}
