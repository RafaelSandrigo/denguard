<?php

namespace Tests\Unit\Services;

use App\Services\SetorPoint;
use App\Services\SetorProximityGrouper;
use PHPUnit\Framework\TestCase;

class SetorProximityGrouperTest extends TestCase
{
    private SetorProximityGrouper $grouper;

    protected function setUp(): void
    {
        parent::setUp();

        $this->grouper = new SetorProximityGrouper;
    }

    public function test_keeps_nearby_setores_in_the_same_group(): void
    {
        $setores = [
            new SetorPoint('oeste-1', -50.40, -21.30),
            new SetorPoint('leste-1', -50.30, -21.30),
            new SetorPoint('leste-2', -50.29, -21.30),
            new SetorPoint('oeste-2', -50.39, -21.30),
        ];

        $this->assertSame([['oeste-1', 'oeste-2'], ['leste-1', 'leste-2']], $this->grouper->group($setores, 2));
    }

    public function test_seeds_each_group_with_the_best_ranked_setor_left(): void
    {
        $setores = [
            new SetorPoint('a', 0.00, 0.00),
            new SetorPoint('b', 0.00, 0.10),
            new SetorPoint('c', 0.00, 0.01),
            new SetorPoint('d', 0.00, 0.11),
        ];

        $this->assertSame([['a', 'c'], ['b', 'd']], $this->grouper->group($setores, 2));
    }

    public function test_keeps_ranking_order_inside_a_group(): void
    {
        $setores = [
            new SetorPoint('semente', 0.00, 0.00),
            new SetorPoint('longe', 0.00, 0.02),
            new SetorPoint('perto', 0.00, 0.01),
        ];

        $this->assertSame([['semente', 'longe', 'perto']], $this->grouper->group($setores, 3));
    }

    public function test_breaks_distance_ties_by_ranking(): void
    {
        $setores = [
            new SetorPoint('semente', 0.00, 0.00),
            new SetorPoint('norte', 0.00, 0.01),
            new SetorPoint('sul', 0.00, -0.01),
        ];

        $this->assertSame([['semente', 'norte'], ['sul']], $this->grouper->group($setores, 2));
    }

    public function test_weights_longitude_by_the_latitude(): void
    {
        // A 60° de latitude, 0,02° de longitude medem ~0,01° de arco: o vizinho a leste fica mais perto que o a norte.
        $setores = [
            new SetorPoint('semente', 0.00, 60.00),
            new SetorPoint('norte', 0.00, 60.015),
            new SetorPoint('leste', 0.02, 60.00),
        ];

        $this->assertSame([['semente', 'leste'], ['norte']], $this->grouper->group($setores, 2));
    }

    public function test_returns_no_groups_without_setores(): void
    {
        $this->assertSame([], $this->grouper->group([], 3));
    }
}
