<?php

namespace App\Services;

/**
 * Divide setores já selecionados em grupos de setores próximos entre si (agrupamento guloso por semente).
 *
 * O setor de melhor ranking ainda livre vira a semente do próximo grupo, que recebe os setores livres mais
 * próximos dela. É determinístico e mantém o setor mais urgente na primeira equipe; o último grupo fica com o
 * que sobrou e pode sair mais espalhado (docs/melhorias.md).
 */
class SetorProximityGrouper
{
    /**
     * Agrupa os setores, recebidos em ordem de ranking, em grupos de até $groupSize; cada grupo sai em ordem de ranking.
     *
     * Exemplo: $grouper->group([$oeste1, $leste1, $leste2, $oeste2], 2) // [['oeste1', 'oeste2'], ['leste1', 'leste2']]
     *
     * @param  list<SetorPoint>  $setores
     * @return list<list<string>>
     */
    public function group(array $setores, int $groupSize): array
    {
        $groups = [];
        $free = $setores;

        while ($free !== []) {
            $seed = array_shift($free);
            $neighbors = array_slice($this->sortByDistance($free, $seed), 0, $groupSize - 1, true);
            $free = array_values(array_diff_key($free, $neighbors));

            // As chaves de $neighbors são as posições no ranking: ordená-las devolve o grupo em ordem de ranking.
            ksort($neighbors);
            $groups[] = array_map(fn (SetorPoint $setor): string => $setor->cdSetor, [$seed, ...array_values($neighbors)]);
        }

        return $groups;
    }

    /**
     * Ordena do mais próximo ao mais distante da semente, preservando as chaves; o uasort é estável, então o
     * empate de distância fica em ordem de ranking.
     *
     * @param  list<SetorPoint>  $setores
     * @return array<int, SetorPoint>
     */
    private function sortByDistance(array $setores, SetorPoint $seed): array
    {
        uasort($setores, fn (SetorPoint $a, SetorPoint $b): int => $this->squaredDistance($seed, $a) <=> $this->squaredDistance($seed, $b));

        return $setores;
    }

    /**
     * Distância equirretangular ao quadrado, em graus: na escala de uma cidade basta corrigir a longitude pelo
     * cosseno da latitude, sem fórmula geodésica.
     */
    private function squaredDistance(SetorPoint $from, SetorPoint $to): float
    {
        $deltaLon = ($to->lon - $from->lon) * cos(deg2rad($from->lat));
        $deltaLat = $to->lat - $from->lat;

        return $deltaLon ** 2 + $deltaLat ** 2;
    }
}
