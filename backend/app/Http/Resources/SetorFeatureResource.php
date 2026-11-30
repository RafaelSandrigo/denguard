<?php

namespace App\Http\Resources;

use App\Models\PrioridadeSetor;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property PrioridadeSetor $resource
 */
class SetorFeatureResource extends JsonResource
{
    /**
     * Formata um setor como Feature GeoJSON; exige o escopo withGeometry na consulta.
     *
     * Exemplo: SetorFeatureResource::collection(PrioridadeSetor::query()->withGeometry()->get())
     *
     * @return array{type: string, geometry: array<string, mixed>, properties: array<string, string|int|float|bool|null>}
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'Feature',
            'geometry' => json_decode((string) $this->resource->geometry_geojson, true, flags: JSON_THROW_ON_ERROR),
            'properties' => (new SetorPropertiesResource($this->resource))->resolve($request),
        ];
    }
}
