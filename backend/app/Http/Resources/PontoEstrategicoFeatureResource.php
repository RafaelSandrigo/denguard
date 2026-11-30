<?php

namespace App\Http\Resources;

use App\Models\PontoEstrategico;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property PontoEstrategico $resource
 */
class PontoEstrategicoFeatureResource extends JsonResource
{
    /** @var list<string> */
    public const PROPERTIES = [
        'id', 'nome', 'categoria', 'cnae', 'endereco', 'precisao_geo', 'origem', 'cd_setor',
        'ultima_visita', 'dias_sem_vistoria', 'vencido',
    ];

    /**
     * Formata um ponto estratégico como Feature GeoJSON de ponto; exige o escopo withVistoria na consulta.
     *
     * Exemplo: PontoEstrategicoFeatureResource::collection(PontoEstrategico::query()->withVistoria($ref)->get())
     *
     * @return array{type: string, geometry: array<string, mixed>|null, properties: array<string, string|int|bool|null>}
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'Feature',
            'geometry' => $this->geometry(),
            'properties' => [
                ...$this->resource->only(self::PROPERTIES),
                'ultima_visita' => $this->ultimaVisita(),
            ],
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function geometry(): ?array
    {
        $geojson = $this->resource->geometry_geojson;

        return $geojson === null ? null : json_decode((string) $geojson, true, flags: JSON_THROW_ON_ERROR);
    }

    private function ultimaVisita(): ?string
    {
        $ultimaVisita = $this->resource->ultima_visita;

        return $ultimaVisita === null ? null : CarbonImmutable::parse((string) $ultimaVisita)->toIso8601ZuluString();
    }
}
