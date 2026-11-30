<?php

namespace App\Http\Controllers;

use App\Http\Resources\SetorListEnvelope;
use App\Models\PrioridadeSetor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PontoCegoController extends Controller
{
    public function __construct(private readonly SetorListEnvelope $envelope) {}

    /**
     * Lista os pontos cegos (risco alto e pouca cobertura), sem geometria, do maior risco estrutural ao menor.
     *
     * Exemplo: GET /api/v1/pontos-cegos -> {"data_referencia":"2026-11-29T18:00:00Z","setores":[...]}
     */
    public function __invoke(Request $request): JsonResponse
    {
        $setores = PrioridadeSetor::query()->blindSpots()->get();

        return $this->contractJson($this->envelope->wrap($setores, $request));
    }
}
