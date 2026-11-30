<?php

namespace Tests\Feature\Api;

use App\Http\Resources\SetorPropertiesResource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InsertsDomainRows;
use Tests\TestCase;

class SetorIndexTest extends TestCase
{
    use InsertsDomainRows;
    use RefreshDatabase;

    private const SETOR_ALTO_RISCO = '350650805000001';

    private const SETOR_BAIXO_RISCO = '350650805000002';

    protected function setUp(): void
    {
        parent::setUp();

        $this->insertSetor(self::SETOR_BAIXO_RISCO, 'Setor Jardim', -50.3400, 120, '0.2000');
        $this->insertSetor(self::SETOR_ALTO_RISCO, 'Setor Centro', -50.3500, 300, '0.9000');
    }

    public function test_returns_feature_collection_with_the_contract_structure(): void
    {
        $response = $this->getJson('/api/v1/setores');

        $response->assertOk()->assertExactJsonStructure([
            'type',
            'data_referencia',
            'features' => ['*' => [
                'type',
                'geometry' => ['type', 'coordinates'],
                'properties' => SetorPropertiesResource::PROPERTIES,
            ]],
        ]);
        $response->assertJsonPath('type', 'FeatureCollection')
            ->assertJsonPath('features.0.type', 'Feature')
            ->assertJsonPath('features.0.geometry.type', 'MultiPolygon');
    }

    public function test_properties_use_the_contract_types(): void
    {
        $properties = $this->getJson('/api/v1/setores')->json('features.0.properties');

        $this->assertSame(self::SETOR_ALTO_RISCO, $properties['cd_setor']);
        $this->assertSame(300, $properties['domicilios']);
        $this->assertSame(0.9, $properties['risco_estrutural']);
        $this->assertSame(0.0, $properties['cobertura_30d']);
        $this->assertNull($properties['indice_foco_30d']);
        $this->assertTrue($properties['foco_estimado']);
        $this->assertSame(1.0, $properties['c_sem_cobertura']);
        $this->assertSame(1, $properties['ranking']);
        $this->assertIsFloat($properties['prioridade']);
        $this->assertIsBool($properties['ponto_cego']);
    }

    public function test_motivos_is_the_list_from_the_view_keeping_the_decimal_comma(): void
    {
        $this->getJson('/api/v1/setores')->assertJsonPath('features.0.properties.motivos', [
            'risco estrutural alto (0,90)',
            'sem vistoria nos últimos 30 dias',
            'ponto cego',
        ]);
    }

    public function test_motivos_is_an_empty_list_when_nothing_explains_the_prioridade(): void
    {
        $setorCoberto = '350650805000003';
        $this->insertSetor($setorCoberto, 'Setor Coberto', -50.3300, 1, '0.1000');
        $this->insertVisita($setorCoberto, 'simulado', '2026-11-29 18:00:00+00');

        $features = collect($this->getJson('/api/v1/setores')->json('features'));

        $this->assertSame([], $features->firstWhere('properties.cd_setor', $setorCoberto)['properties']['motivos']);
    }

    public function test_orders_features_by_ranking(): void
    {
        $response = $this->getJson('/api/v1/setores');

        $response->assertJsonPath('features.0.properties.cd_setor', self::SETOR_ALTO_RISCO)
            ->assertJsonPath('features.1.properties.cd_setor', self::SETOR_BAIXO_RISCO);
    }

    public function test_data_referencia_is_the_last_simulated_visita_in_iso_utc(): void
    {
        $this->insertVisita(self::SETOR_BAIXO_RISCO, 'simulado', '2026-11-29 15:00:00-03');

        $this->getJson('/api/v1/setores')->assertJsonPath('data_referencia', '2026-11-29T18:00:00Z');
    }

    public function test_data_referencia_is_iso_utc_without_simulated_visitas(): void
    {
        $dataReferencia = $this->getJson('/api/v1/setores')->json('data_referencia');

        $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/', $dataReferencia);
    }

    public function test_rounds_geometry_coordinates_to_6_decimals(): void
    {
        DB::statement('UPDATE setores SET geom = ST_Translate(geom, 0.0000004, 0) WHERE cd_setor = ?', [self::SETOR_ALTO_RISCO]);

        $coordinates = $this->getJson('/api/v1/setores')->json('features.0.geometry.coordinates');

        $this->assertSame(-50.35, $coordinates[0][0][0][0]);
    }

    public function test_returns_empty_collection_without_setores(): void
    {
        DB::table('setores')->delete();

        $this->getJson('/api/v1/setores')->assertOk()->assertJsonPath('features', []);
    }
}
