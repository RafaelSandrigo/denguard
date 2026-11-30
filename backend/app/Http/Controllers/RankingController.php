<?php

namespace App\Http\Controllers;

use App\Http\Requests\RankingRequest;
use App\Http\Resources\SetorPropertiesResource;
use App\Models\PrioridadeSetor;
use App\Queries\DataReferenciaQuery;
use Illuminate\Http\JsonResponse;

class RankingController extends Controller
{
    public function __construct(private readonly DataReferenciaQuery $dataReferencia) {}

    /**
     * Lista os setores mais prioritários, sem geometria, em ordem de ranking; corta pelo limite mesmo num empate.
     *
     * Exemplo: GET /api/v1/ranking?limite=3 -> {"data_referencia":"2026-11-29T18:00:00Z","setores":[...]}
     */
    public function __invoke(RankingRequest $request): JsonResponse
    {
        $setores = PrioridadeSetor::query()->orderedByRanking()->limit($request->limite())->get();

        return $this->contractJson([
            'data_referencia' => $this->dataReferencia->current()->toIso8601ZuluString(),
            'setores' => SetorPropertiesResource::collection($setores)->resolve($request),
        ]);
    }
}
