<?php

namespace App\Http\Resources;

use App\Models\Visita;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property Visita $resource
 */
class VisitaCreatedResource extends JsonResource
{
    /**
     * Resposta 201 do POST /visitas: id, setor calculado e ranking/prioridade do setor já com a visita.
     *
     * Exemplo: (new VisitaCreatedResource($visita))->resolve() // ['id' => 42, 'cd_setor' => '3506...', 'setor' => [...]]
     *
     * @return array{id: int, cd_setor: string, setor: array{ranking: int, prioridade: float}}
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'cd_setor' => $this->resource->cd_setor,
            'setor' => [
                'ranking' => $this->resource->prioridadeSetor->ranking,
                'prioridade' => $this->resource->prioridadeSetor->prioridade,
            ],
        ];
    }
}
