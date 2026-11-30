<?php

namespace Tests\Feature\Api;

use App\Http\Resources\SetorPropertiesResource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\InsertsDomainRows;
use Tests\TestCase;

class RankingIndexTest extends TestCase
{
    use InsertsDomainRows;
    use RefreshDatabase;

    private const TOTAL_SETORES = 12;

    protected function setUp(): void
    {
        parent::setUp();

        for ($posicao = 1; $posicao <= self::TOTAL_SETORES; $posicao++) {
            $risco = sprintf('%.4f', 1 - $posicao * 0.05);
            $this->insertSetor($this->cdSetor($posicao), "Setor {$posicao}", -50.40 + $posicao * 0.01, 100, $risco);
        }
    }

    public function test_returns_the_contract_structure_without_geometry(): void
    {
        $response = $this->getJson('/api/v1/ranking');

        $response->assertOk()->assertExactJsonStructure([
            'data_referencia',
            'setores' => ['*' => SetorPropertiesResource::PROPERTIES],
        ]);
        $this->assertIsFloat($response->json('setores.0.prioridade'));
        $response->assertJsonPath('setores.0.motivos', [
            'risco estrutural alto (0,95)',
            'sem vistoria nos últimos 30 dias',
            'ponto cego',
        ]);
    }

    public function test_returns_10_setores_by_default(): void
    {
        $this->getJson('/api/v1/ranking')->assertJsonCount(10, 'setores');
    }

    public function test_returns_the_first_setores_in_ranking_order(): void
    {
        $response = $this->getJson('/api/v1/ranking?limite=3');

        $response->assertJsonCount(3, 'setores')
            ->assertJsonPath('setores.*.cd_setor', [$this->cdSetor(1), $this->cdSetor(2), $this->cdSetor(3)])
            ->assertJsonPath('setores.*.ranking', [1, 2, 3]);
    }

    public function test_accepts_limite_equal_to_the_number_of_setores(): void
    {
        $this->getJson('/api/v1/ranking?limite='.self::TOTAL_SETORES)
            ->assertOk()
            ->assertJsonCount(self::TOTAL_SETORES, 'setores');
    }

    public function test_cuts_by_row_count_inside_a_tie(): void
    {
        $this->insertSetor('350650805099998', 'Empate A', -50.10, 100, '1.0000');
        $this->insertSetor('350650805099999', 'Empate B', -50.09, 100, '1.0000');

        $response = $this->getJson('/api/v1/ranking?limite=1');

        $response->assertJsonCount(1, 'setores')
            ->assertJsonPath('setores.0.cd_setor', '350650805099998')
            ->assertJsonPath('setores.0.ranking', 1);
    }

    #[DataProvider('invalidLimites')]
    public function test_rejects_invalid_limite_with_the_contract_error(string $limite, string $mensagemCampo): void
    {
        $response = $this->getJson('/api/v1/ranking?limite='.$limite);

        $response->assertStatus(422)->assertExactJson([
            'erro' => 'validacao',
            'mensagem' => 'Dados inválidos: limite.',
            'campos' => ['limite' => [$mensagemCampo]],
        ]);
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function invalidLimites(): array
    {
        return [
            'zero' => ['0', 'inválido: 0; esperado inteiro entre 1 e 12'],
            'acima do número de setores' => ['13', 'inválido: 13; esperado inteiro entre 1 e 12'],
            'negativo' => ['-1', 'inválido: -1; esperado inteiro entre 1 e 12'],
            'texto' => ['abc', 'inválido: abc; esperado número inteiro'],
            'decimal' => ['2.5', 'inválido: 2.5; esperado número inteiro'],
        ];
    }

    private function cdSetor(int $posicao): string
    {
        return sprintf('3506508050%05d', $posicao);
    }
}
