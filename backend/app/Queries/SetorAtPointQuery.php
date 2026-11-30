<?php

namespace App\Queries;

use Illuminate\Database\ConnectionInterface;

class SetorAtPointQuery
{
    public function __construct(private readonly ConnectionInterface $database) {}

    /**
     * Devolve o cd_setor do setor que contém o ponto (ST_Contains), ou null se o ponto está fora dos setores.
     *
     * Exemplo: $query->find(-21.295, -50.345) // "350650805000001"
     */
    public function find(float $lat, float $lon): ?string
    {
        $cdSetor = $this->database->scalar(
            'SELECT cd_setor FROM setores WHERE ST_Contains(geom, ST_SetSRID(ST_MakePoint(?, ?), 4326)) ORDER BY cd_setor LIMIT 1',
            [$lon, $lat],
        );

        return $cdSetor === null ? null : (string) $cdSetor;
    }
}
