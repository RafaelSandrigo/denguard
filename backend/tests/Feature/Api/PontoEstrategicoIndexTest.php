<?php

namespace Tests\Feature\Api;

use App\Http\Resources\PontoEstrategicoFeatureResource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\InsertsDomainRows;
use Tests\TestCase;

class PontoEstrategicoIndexTest extends TestCase
{
    use InsertsDomainRows;
    use RefreshDatabase;

    private const SETOR = '350650805000001';

    private const DATA_REFERENCIA = '2026-11-29 18:00:00+00';

    private int $nuncaVisitado;

    private int $visitadoHa5Dias;

    private int $visitadoHa15Dias;

    private int $visitadoHa19Dias;

    private int $foraDosSetores;

    protected function setUp(): void
    {
        parent::setUp();

        $this->insertSetor(self::SETOR, 'Setor Centro', -50.3500, 100, '0.9000');
        $this->insertVisita(self::SETOR, 'simulado', self::DATA_REFERENCIA);
        $this->nuncaVisitado = $this->insertPontoEstrategicoWith(['cd_setor' => self::SETOR]);
        $this->visitadoHa5Dias = $this->insertVisitedPonto('2026-11-24 06:00:00+00');
        $this->visitadoHa15Dias = $this->insertVisitedPonto('2026-11-14 18:00:00+00');
        $this->visitadoHa19Dias = $this->insertVisitedPonto('2026-11-10 18:00:00+00');
        $this->foraDosSetores = $this->insertPontoEstrategicoWith(['cd_setor' => null]);
        $this->insertPontoEstrategicoWith(['cd_setor' => self::SETOR, 'mei' => true, 'geom' => null, 'endereco' => null]);
        $this->insertPontoEstrategicoWith(['cd_setor' => self::SETOR, 'ativo' => false]);
    }

    public function test_returns_point_feature_collection_with_the_contract_structure(): void
    {
        $response = $this->getJson('/api/v1/pontos-estrategicos');

        $response->assertOk()->assertExactJsonStructure([
            'type',
            'data_referencia',
            'features' => ['*' => [
                'type',
                'geometry' => ['type', 'coordinates'],
                'properties' => PontoEstrategicoFeatureResource::PROPERTIES,
            ]],
        ]);
        $response->assertJsonPath('type', 'FeatureCollection')
            ->assertJsonPath('data_referencia', '2026-11-29T18:00:00Z')
            ->assertJsonPath('features.0.geometry', ['type' => 'Point', 'coordinates' => [-50.345, -21.295]]);
    }

    public function test_lists_only_active_non_mei_pontos(): void
    {
        $this->assertSame(
            [$this->nuncaVisitado, $this->visitadoHa5Dias, $this->visitadoHa15Dias, $this->visitadoHa19Dias, $this->foraDosSetores],
            $this->ids($this->getJson('/api/v1/pontos-estrategicos')),
        );
    }

    public function test_never_visited_ponto_is_vencido_without_dias(): void
    {
        $properties = $this->propertiesOf($this->nuncaVisitado);

        $this->assertNull($properties['ultima_visita']);
        $this->assertNull($properties['dias_sem_vistoria']);
        $this->assertTrue($properties['vencido']);
    }

    public function test_recently_visited_ponto_has_floored_dias_and_is_not_vencido(): void
    {
        $properties = $this->propertiesOf($this->visitadoHa5Dias);

        $this->assertSame('2026-11-24T06:00:00Z', $properties['ultima_visita']);
        $this->assertSame(5, $properties['dias_sem_vistoria']);
        $this->assertFalse($properties['vencido']);
    }

    public function test_ponto_visited_exactly_15_days_ago_is_not_vencido(): void
    {
        $properties = $this->propertiesOf($this->visitadoHa15Dias);

        $this->assertSame(15, $properties['dias_sem_vistoria']);
        $this->assertFalse($properties['vencido']);
    }

    public function test_visita_after_data_referencia_counts_zero_dias(): void
    {
        $visitadoDepois = $this->insertVisitedPonto('2026-11-30 10:00:00+00');

        $properties = $this->propertiesOf($visitadoDepois);

        $this->assertSame(0, $properties['dias_sem_vistoria']);
        $this->assertFalse($properties['vencido']);
    }

    public function test_ponto_outside_setores_has_null_cd_setor(): void
    {
        $this->assertNull($this->propertiesOf($this->foraDosSetores)['cd_setor']);
    }

    public function test_filters_only_vencidos(): void
    {
        $this->assertSame(
            [$this->nuncaVisitado, $this->visitadoHa19Dias, $this->foraDosSetores],
            $this->ids($this->getJson('/api/v1/pontos-estrategicos?vencidos=true')),
        );
    }

    public function test_filters_only_not_vencidos(): void
    {
        $this->assertSame(
            [$this->visitadoHa5Dias, $this->visitadoHa15Dias],
            $this->ids($this->getJson('/api/v1/pontos-estrategicos?vencidos=false')),
        );
    }

    public function test_rejects_invalid_vencidos_with_the_contract_error(): void
    {
        $this->getJson('/api/v1/pontos-estrategicos?vencidos=sim')->assertStatus(422)->assertExactJson([
            'erro' => 'validacao',
            'mensagem' => 'Dados inválidos: vencidos.',
            'campos' => ['vencidos' => ['inválido: sim; esperado true ou false']],
        ]);
    }

    private function insertVisitedPonto(string $visitadoEm): int
    {
        $id = $this->insertPontoEstrategicoWith(['cd_setor' => self::SETOR]);
        $this->insertVisitaPontoEstrategico($id, self::SETOR, $visitadoEm);

        return $id;
    }

    /**
     * @return list<int>
     */
    private function ids(TestResponse $response): array
    {
        return $response->assertOk()->json('features.*.properties.id');
    }

    /**
     * @return array<string, string|int|bool|null>
     */
    private function propertiesOf(int $id): array
    {
        $features = $this->getJson('/api/v1/pontos-estrategicos')->json('features');
        $feature = collect($features)->firstWhere('properties.id', $id);
        $this->assertNotNull($feature, "Ponto estratégico {$id} ausente da resposta.");

        return $feature['properties'];
    }
}
