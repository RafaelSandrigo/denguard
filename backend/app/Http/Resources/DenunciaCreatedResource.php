<?php

namespace App\Http\Resources;

use App\Models\Denuncia;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property Denuncia $resource
 */
class DenunciaCreatedResource extends JsonResource
{
    /**
     * Resposta 201 do POST /denuncias: id e setor calculado; nada do que o cidadão escreveu volta.
     *
     * Exemplo: (new DenunciaCreatedResource($denuncia))->resolve() // ['id' => 49, 'cd_setor' => '350650805000001']
     *
     * @return array{id: int, cd_setor: string}
     */
    public function toArray(Request $request): array
    {
        return ['id' => $this->resource->id, 'cd_setor' => $this->resource->cd_setor];
    }
}
