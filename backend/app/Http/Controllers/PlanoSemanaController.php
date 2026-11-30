<?php

namespace App\Http\Controllers;

use App\Actions\BuildPlanoSemana;
use App\Http\Requests\PlanoSemanaRequest;
use Illuminate\Http\JsonResponse;

class PlanoSemanaController extends Controller
{
    public function __construct(private readonly BuildPlanoSemana $buildPlano) {}

    /**
     * Devolve o plano da semana: os setores mais prioritários divididos por proximidade entre as equipes.
     *
     * Exemplo: GET /api/v1/plano-semana?equipes=4&setores_por_equipe=4 -> {"semana":202647,"equipes":[...],...}
     */
    public function __invoke(PlanoSemanaRequest $request): JsonResponse
    {
        return $this->contractJson($this->buildPlano->handle($request->equipes(), $request->setoresPorEquipe()));
    }
}
