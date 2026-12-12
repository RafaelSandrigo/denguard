<?php

namespace App\Http\Resources;

use App\Actions\RegisterDenunciaResult;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property RegisterDenunciaResult $resource
 */
class DenunciaCreatedResource extends JsonResource
{
    /**
     * Resposta do POST /denuncias (201 nova, 200 duplicada): id, setor e se já existia uma denúncia próxima;
     * nada do que o cidadão escreveu volta.
     *
     * Exemplo: (new DenunciaCreatedResource($result))->resolve() // ['id' => 49, 'cd_setor' => '350650805000001', 'duplicada' => false]
     *
     * @return array{id: int, cd_setor: string, duplicada: bool}
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'cd_setor' => $this->resource->cdSetor,
            'duplicada' => $this->resource->duplicada,
        ];
    }
}
