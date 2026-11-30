<?php

namespace App\Services;

/**
 * Um setor reduzido a um ponto (WGS84) para comparar distâncias entre setores.
 *
 * Exemplo: new SetorPoint('350650805000001', -50.345, -21.295)
 */
final readonly class SetorPoint
{
    public function __construct(
        public string $cdSetor,
        public float $lon,
        public float $lat,
    ) {}
}
