<?php

namespace App\Http\Resources;

use App\Models\Denuncia;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property Denuncia $resource
 */
class DenunciaFeatureResource extends JsonResource
{
    /** @var list<string> */
    public const PROPERTIES = ['id', 'cd_setor', 'descricao', 'status', 'criado_em', 'tem_foto'];

    /**
     * Formata uma denúncia como Feature GeoJSON de ponto; exige o escopo withGeometry na consulta.
     * A foto não sai (só tem_foto) e origem e visita_id ficam internos.
     *
     * Exemplo: DenunciaFeatureResource::collection(Denuncia::query()->withGeometry()->get())
     *
     * @return array{type: string, geometry: array<string, mixed>, properties: array<string, string|int|bool|null>}
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'Feature',
            'geometry' => json_decode((string) $this->resource->geometry_geojson, true, flags: JSON_THROW_ON_ERROR),
            'properties' => [
                'id' => $this->resource->id,
                'cd_setor' => $this->resource->cd_setor,
                'descricao' => $this->resource->descricao,
                'status' => $this->resource->status,
                'criado_em' => $this->resource->criado_em->toIso8601ZuluString(),
                'tem_foto' => $this->resource->foto_path !== null,
            ],
        ];
    }
}
