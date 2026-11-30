<?php

namespace App\Http\Resources;

use App\Models\PrioridadeSetor;
use App\Queries\DataReferenciaQuery;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;

class SetorListEnvelope
{
    public function __construct(private readonly DataReferenciaQuery $dataReferencia) {}

    /**
     * Monta o corpo das listas de setores sem geometria (/ranking, /pontos-cegos): {data_referencia, setores}.
     *
     * Exemplo: $envelope->wrap($setores, $request) // ['data_referencia' => '2026-11-29T18:00:00Z', 'setores' => [...]]
     *
     * @param  Collection<int, PrioridadeSetor>  $setores
     * @return array{data_referencia: string, setores: array<int, array<string, string|int|float|bool|null>>}
     */
    public function wrap(Collection $setores, Request $request): array
    {
        return [
            'data_referencia' => $this->dataReferencia->current()->toIso8601ZuluString(),
            'setores' => SetorPropertiesResource::collection($setores)->resolve($request),
        ];
    }
}
