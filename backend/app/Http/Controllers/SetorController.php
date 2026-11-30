<?php

namespace App\Http\Controllers;

use App\Http\Resources\SetorFeatureResource;
use App\Models\PrioridadeSetor;
use App\Queries\DataReferenciaQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SetorController extends Controller
{
    public function __construct(private readonly DataReferenciaQuery $dataReferencia) {}

    /**
     * Lista todos os setores como FeatureCollection GeoJSON, com as colunas da view prioridade_setor.
     *
     * Exemplo: GET /api/v1/setores -> {"type":"FeatureCollection","data_referencia":"2026-11-29T18:00:00Z","features":[...]}
     */
    public function __invoke(Request $request): JsonResponse
    {
        $setores = PrioridadeSetor::query()->withGeometry()->orderedByRanking()->get();

        return $this->contractJson([
            'type' => 'FeatureCollection',
            'data_referencia' => $this->dataReferencia->current()->toIso8601ZuluString(),
            'features' => SetorFeatureResource::collection($setores)->resolve($request),
        ]);
    }
}
