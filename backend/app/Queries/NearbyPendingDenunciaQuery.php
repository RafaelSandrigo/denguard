<?php

namespace App\Queries;

use App\Models\Denuncia;
use Carbon\CarbonImmutable;
use Illuminate\Container\Attributes\Config;

class NearbyPendingDenunciaQuery
{
    public function __construct(
        #[Config('denguard.denuncias.duplicata.raio_m')] private readonly int $radiusMeters,
        #[Config('denguard.denuncias.duplicata.janela_horas')] private readonly int $windowHours,
    ) {}

    /**
     * Denúncia pendente mais antiga a até o raio configurado do ponto e criada dentro da janela, ou null.
     *
     * Exemplo: $query->find(-21.295, -50.345)?->id // 49
     */
    public function find(float $lat, float $lon): ?Denuncia
    {
        // O cast para geography mede em metros (a coluna é geometry, em graus). A tabela é pequena e o filtro
        // de status e data vem antes, então o índice GIST da geometry não faz falta aqui.
        return Denuncia::query()
            ->pendente()
            ->where('criado_em', '>=', CarbonImmutable::now()->subHours($this->windowHours))
            ->whereRaw(
                'ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?)',
                [$lon, $lat, $this->radiusMeters],
            )
            ->orderBy('id')
            ->first();
    }
}
