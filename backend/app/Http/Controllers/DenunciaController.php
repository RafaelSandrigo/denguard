<?php

namespace App\Http\Controllers;

use App\Actions\AbsorbBotDenuncia;
use App\Actions\RegisterDenuncia;
use App\Http\Requests\DenunciaIndexRequest;
use App\Http\Requests\DenunciaStoreRequest;
use App\Http\Resources\DenunciaCreatedResource;
use App\Http\Resources\DenunciaFeatureResource;
use App\Models\Denuncia;
use Illuminate\Http\JsonResponse;

class DenunciaController extends Controller
{
    /**
     * Lista as denúncias como FeatureCollection GeoJSON de pontos, em ordem de id, sem a foto.
     *
     * Exemplo: GET /api/v1/denuncias?status=pendente -> {"type":"FeatureCollection","features":[...]}
     */
    public function index(DenunciaIndexRequest $request): JsonResponse
    {
        $denuncias = Denuncia::query()->withGeometry()->filterStatus($request->status())->orderBy('denuncias.id')->get();

        return $this->contractJson([
            'type' => 'FeatureCollection',
            'features' => DenunciaFeatureResource::collection($denuncias)->resolve($request),
        ]);
    }

    /**
     * Registra a denúncia do cidadão (rota pública, com limite por IP) e devolve o id e o setor calculado.
     * Ordem: validação, honeypot (finge sucesso), duplicata (200), teto do setor (429) e, por fim, grava (201).
     *
     * Exemplo: POST /api/v1/denuncias (multipart) -> 201 {"id":49,"cd_setor":"350650805000001","duplicada":false}
     */
    public function store(
        DenunciaStoreRequest $request,
        RegisterDenuncia $registerDenuncia,
        AbsorbBotDenuncia $absorbBotDenuncia,
    ): JsonResponse {
        $result = $request->honeypotFilled() ? $absorbBotDenuncia->handle($request) : $registerDenuncia->handle($request);

        return $this->contractJson((new DenunciaCreatedResource($result))->resolve($request), $result->duplicada ? 200 : 201);
    }
}
