<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\InsertsDomainRows;
use Tests\TestCase;

class PlanoSemanaShowTest extends TestCase
{
    use InsertsDomainRows;
    use RefreshDatabase;

    // Dois bairros distantes ~10 km. O ranking alterna entre eles (O1, L1, L2, O2): o round-robin misturaria os
    // bairros nas equipes; a divisão por proximidade mantém cada bairro numa equipe só.
    private const OESTE_1 = '350650805000001';

    private const LESTE_1 = '350650805000002';

    private const LESTE_2 = '350650805000003';

    private const OESTE_2 = '350650805000004';

    private const FORA_DA_SEMANA = '350650805000005';

    private const SE_ATUAL = 202647;

    protected function setUp(): void
    {
        parent::setUp();

        $this->insertSetorAt(self::OESTE_1, 'Oeste 1', -50.40, -21.30, 100, '0.9500');
        $this->insertSetorAt(self::LESTE_1, 'Leste 1', -50.30, -21.30, 100, '0.9000');
        $this->insertSetorAt(self::LESTE_2, 'Leste 2', -50.29, -21.30, 100, '0.8500');
        $this->insertSetorAt(self::OESTE_2, 'Oeste 2', -50.39, -21.30, 100, '0.8000');
        $this->insertSetorAt(self::FORA_DA_SEMANA, 'Fora', -50.38, -21.30, 100, '0.1000');
    }

    public function test_returns_the_contract_structure(): void
    {
        $this->insertAlerta(3);

        $this->getJson('/api/v1/plano-semana?equipes=2&setores_por_equipe=2')->assertOk()->assertExactJsonStructure([
            'data_referencia',
            'semana',
            'agentes_por_equipe',
            'alerta' => ['nivel', 'tendencia'],
            'urgencia',
            'equipes' => ['*' => ['equipe', 'setores' => ['*' => ['cd_setor', 'rotulo', 'prioridade', 'motivos']]]],
            'pontos_estrategicos_vencidos',
            'denuncias_pendentes',
        ]);
    }

    public function test_groups_the_selected_setores_by_proximity(): void
    {
        $response = $this->getJson('/api/v1/plano-semana?equipes=2&setores_por_equipe=2');

        $response->assertJsonPath('equipes.0.equipe', 1)
            ->assertJsonPath('equipes.0.setores.*.cd_setor', [self::OESTE_1, self::OESTE_2])
            ->assertJsonPath('equipes.1.equipe', 2)
            ->assertJsonPath('equipes.1.setores.*.cd_setor', [self::LESTE_1, self::LESTE_2]);
    }

    public function test_setores_carry_rotulo_prioridade_and_motivos_from_the_view(): void
    {
        $setor = $this->getJson('/api/v1/plano-semana?equipes=1&setores_por_equipe=1')->json('equipes.0.setores.0');

        $this->assertSame(self::OESTE_1, $setor['cd_setor']);
        $this->assertSame('Oeste 1', $setor['rotulo']);
        $this->assertIsFloat($setor['prioridade']);
        $this->assertSame(['risco estrutural alto (0,95)', 'sem vistoria nos últimos 30 dias', 'ponto cego'], $setor['motivos']);
    }

    public function test_selects_the_setores_by_ranking_before_grouping(): void
    {
        $response = $this->getJson('/api/v1/plano-semana?equipes=1&setores_por_equipe=3');

        $response->assertJsonCount(1, 'equipes')
            ->assertJsonPath('equipes.0.setores.*.cd_setor', [self::OESTE_1, self::LESTE_1, self::LESTE_2]);
    }

    public function test_uses_the_defaults_from_config(): void
    {
        config([
            'denguard.plano_semana.equipes' => 2,
            'denguard.plano_semana.setores_por_equipe' => 1,
            'denguard.plano_semana.agentes_por_equipe' => 7,
        ]);

        $this->getJson('/api/v1/plano-semana')
            ->assertOk()
            ->assertJsonPath('agentes_por_equipe', 7)
            ->assertJsonCount(2, 'equipes')
            ->assertJsonCount(1, 'equipes.0.setores');
    }

    #[DataProvider('urgencias')]
    public function test_maps_the_alerta_nivel_to_urgencia(int $nivel, string $urgencia): void
    {
        $this->insertAlerta($nivel);

        $this->getJson('/api/v1/plano-semana?equipes=1&setores_por_equipe=1')
            ->assertJsonPath('semana', self::SE_ATUAL)
            ->assertJsonPath('alerta', ['nivel' => $nivel, 'tendencia' => 'estavel'])
            ->assertJsonPath('urgencia', $urgencia);
    }

    /**
     * @return array<string, array{int, string}>
     */
    public static function urgencias(): array
    {
        return [
            'verde' => [1, 'baixa'],
            'amarelo' => [2, 'moderada'],
            'laranja' => [3, 'alta'],
            'vermelho' => [4, 'critica'],
        ];
    }

    public function test_builds_the_plan_without_alerta(): void
    {
        $this->getJson('/api/v1/plano-semana?equipes=2&setores_por_equipe=2')
            ->assertOk()
            ->assertJsonPath('semana', null)
            ->assertJsonPath('alerta', null)
            ->assertJsonPath('urgencia', null)
            ->assertJsonCount(2, 'equipes');
    }

    public function test_lists_only_overdue_visible_pontos_of_the_selected_setores_most_overdue_first(): void
    {
        $this->insertVisita(self::OESTE_1, 'simulado', '2026-11-29 18:00:00+00');
        $atrasado20 = $this->insertPontoVisitadoEm(self::OESTE_1, '2026-11-09 18:00:00+00');
        $nuncaVisitadoB = $this->insertPontoEstrategicoWith(['cd_setor' => self::LESTE_1, 'nome' => 'Nunca B']);
        $atrasado30 = $this->insertPontoVisitadoEm(self::LESTE_1, '2026-10-30 18:00:00+00');
        $nuncaVisitadoA = $this->insertPontoEstrategicoWith(['cd_setor' => self::OESTE_1, 'nome' => 'Nunca A']);
        $this->insertPontoVisitadoEm(self::OESTE_1, '2026-11-25 18:00:00+00');
        $this->insertPontoEstrategicoWith(['cd_setor' => self::FORA_DA_SEMANA]);
        $this->insertPontoEstrategicoWith(['cd_setor' => self::OESTE_1, 'ativo' => false]);
        $this->insertPontoEstrategicoWith(['cd_setor' => self::OESTE_1, 'mei' => true]);

        $pontos = $this->getJson('/api/v1/plano-semana?equipes=2&setores_por_equipe=2')->json('pontos_estrategicos_vencidos');

        $this->assertSame([$nuncaVisitadoB, $nuncaVisitadoA, $atrasado30, $atrasado20], array_column($pontos, 'id'));
        $this->assertSame(['id' => $nuncaVisitadoB, 'nome' => 'Nunca B', 'cd_setor' => self::LESTE_1, 'dias_sem_vistoria' => null], $pontos[0]);
        $this->assertSame([self::LESTE_1, self::OESTE_1, self::LESTE_1, self::OESTE_1], array_column($pontos, 'cd_setor'));
        $this->assertSame(30, $pontos[2]['dias_sem_vistoria']);
    }

    public function test_breaks_ties_in_dias_sem_vistoria_by_id(): void
    {
        $this->insertVisita(self::OESTE_1, 'simulado', '2026-11-29 18:00:00+00');
        $primeiro = $this->insertPontoVisitadoEm(self::LESTE_1, '2026-11-09 18:00:00+00');
        $segundo = $this->insertPontoVisitadoEm(self::OESTE_1, '2026-11-09 12:00:00+00');

        $pontos = $this->getJson('/api/v1/plano-semana?equipes=2&setores_por_equipe=2')->json('pontos_estrategicos_vencidos');

        $this->assertSame([$primeiro, $segundo], array_column($pontos, 'id'));
    }

    public function test_counts_only_pending_denuncias_of_the_selected_setores(): void
    {
        $this->insertDenuncia(self::OESTE_1, 'pendente');
        $this->insertDenuncia(self::LESTE_2, 'pendente');
        $this->insertDenuncia(self::LESTE_2, 'vistoriada');
        $this->insertDenuncia(self::FORA_DA_SEMANA, 'pendente');

        $this->getJson('/api/v1/plano-semana?equipes=2&setores_por_equipe=2')->assertJsonPath('denuncias_pendentes', 2);
    }

    #[DataProvider('invalidParametros')]
    public function test_rejects_an_invalid_parametro_with_the_contract_error(string $campo, string $valor, string $mensagemCampo): void
    {
        $response = $this->getJson("/api/v1/plano-semana?equipes=1&setores_por_equipe=1&{$campo}={$valor}");

        $response->assertStatus(422)->assertExactJson([
            'erro' => 'validacao',
            'mensagem' => "Dados inválidos: {$campo}.",
            'campos' => [$campo => [$mensagemCampo]],
        ]);
    }

    /**
     * @return array<string, array{string, string, string}>
     */
    public static function invalidParametros(): array
    {
        return [
            'equipes zero' => ['equipes', '0', 'inválido: 0; esperado inteiro entre 1 e 10'],
            'equipes acima de 10' => ['equipes', '11', 'inválido: 11; esperado inteiro entre 1 e 10'],
            'equipes texto' => ['equipes', 'abc', 'inválido: abc; esperado número inteiro'],
            'setores zero' => ['setores_por_equipe', '0', 'inválido: 0; esperado inteiro entre 1 e 10'],
            'setores decimal' => ['setores_por_equipe', '2.5', 'inválido: 2.5; esperado número inteiro'],
        ];
    }

    public function test_rejects_more_setores_than_loaded(): void
    {
        $mensagem = 'inválido: equipes 3 × setores_por_equipe 2 = 6; esperado no máximo 5 (setores carregados)';

        $this->getJson('/api/v1/plano-semana?equipes=3&setores_por_equipe=2')->assertStatus(422)->assertExactJson([
            'erro' => 'validacao',
            'mensagem' => 'Dados inválidos: equipes, setores_por_equipe.',
            'campos' => ['equipes' => [$mensagem], 'setores_por_equipe' => [$mensagem]],
        ]);
    }

    public function test_accepts_exactly_all_loaded_setores(): void
    {
        $this->getJson('/api/v1/plano-semana?equipes=5&setores_por_equipe=1')->assertOk()->assertJsonCount(5, 'equipes');
    }

    private function insertPontoVisitadoEm(string $cdSetor, string $visitadoEm): int
    {
        $id = $this->insertPontoEstrategicoWith(['cd_setor' => $cdSetor]);
        $this->insertVisitaPontoEstrategico($id, $cdSetor, $visitadoEm);

        return $id;
    }

    private function insertAlerta(int $nivel): void
    {
        DB::table('alertas_cidade')->insert([
            'geocode' => '3506508',
            'municipio' => 'Birigui',
            'se' => self::SE_ATUAL,
            'data_ini_se' => '2026-11-22',
            'nivel' => $nivel,
            'casos' => 10,
            'casos_est' => '12.00',
            'rt' => '1.2000',
        ]);
    }
}
