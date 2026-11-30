<?php

namespace Tests\Feature\Api;

use App\Http\Resources\SetorPropertiesResource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InsertsDomainRows;
use Tests\TestCase;

class PontoCegoIndexTest extends TestCase
{
    use InsertsDomainRows;
    use RefreshDatabase;

    private const CEGO_RISCO_MAIOR = '350650805000001';

    private const CEGO_RISCO_MENOR = '350650805000002';

    private const RISCO_ALTO_COM_COBERTURA = '350650805000003';

    protected function setUp(): void
    {
        parent::setUp();

        $this->insertSetor(self::CEGO_RISCO_MENOR, 'Cego menor', -50.40, 100, '0.9000');
        $this->insertSetor(self::CEGO_RISCO_MAIOR, 'Cego maior', -50.39, 100, '0.9500');
        $this->insertSetor(self::RISCO_ALTO_COM_COBERTURA, 'Coberto', -50.38, 10, '0.9000');
        $this->insertVisita(self::RISCO_ALTO_COM_COBERTURA, 'campo', now()->subDay()->toDateTimeString());
        for ($posicao = 4; $posicao <= 8; $posicao++) {
            $this->insertSetor(sprintf('3506508050%05d', $posicao), "Baixo {$posicao}", -50.40 + $posicao * 0.01, 100, '0.1000');
        }
    }

    public function test_returns_the_contract_structure_without_geometry(): void
    {
        $response = $this->getJson('/api/v1/pontos-cegos');

        $response->assertOk()->assertExactJsonStructure([
            'data_referencia',
            'setores' => ['*' => SetorPropertiesResource::PROPERTIES],
        ]);
        $response->assertJsonPath('setores.0.ponto_cego', true);
        $this->assertContains('ponto cego', $response->json('setores.0.motivos'));
    }

    public function test_returns_only_pontos_cegos_by_descending_risco_estrutural(): void
    {
        $response = $this->getJson('/api/v1/pontos-cegos');

        $response->assertJsonPath('setores.*.cd_setor', [self::CEGO_RISCO_MAIOR, self::CEGO_RISCO_MENOR])
            ->assertJsonPath('setores.*.risco_estrutural', [0.95, 0.9]);
    }

    public function test_ignores_limite(): void
    {
        $this->getJson('/api/v1/pontos-cegos?limite=1')->assertOk()->assertJsonCount(2, 'setores');
    }
}
