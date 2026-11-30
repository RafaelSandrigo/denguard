<?php

namespace App\Http\Controllers;

use App\Actions\RegisterVisita;
use App\Http\Requests\VisitaStoreRequest;
use App\Http\Resources\VisitaCreatedResource;
use Illuminate\Http\JsonResponse;

class VisitaController extends Controller
{
    public function __construct(private readonly RegisterVisita $registerVisita) {}

    /**
     * Registra uma visita de campo e devolve o setor com ranking e prioridade atualizados.
     *
     * Exemplo: POST /api/v1/visitas (multipart) -> 201 {"id":42,"cd_setor":"350650805000001","setor":{"ranking":2,"prioridade":0.61}}
     */
    public function __invoke(VisitaStoreRequest $request): JsonResponse
    {
        $visita = $this->registerVisita->handle($request);

        return $this->contractJson((new VisitaCreatedResource($visita))->resolve($request), 201);
    }
}
