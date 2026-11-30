<?php

namespace Tests\Feature\Api;

use App\Http\Resources\DenunciaFeatureResource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\InsertsDomainRows;
use Tests\TestCase;

class DenunciaIndexTest extends TestCase
{
    use InsertsDomainRows;
    use RefreshDatabase;

    private const SETOR = '350650805000001';

    private int $pendente;

    private int $vistoriada;

    protected function setUp(): void
    {
        parent::setUp();

        $this->insertSetor(self::SETOR, 'Setor Centro', -50.3500, 100, '0.9000');
        $this->vistoriada = $this->insertDenuncia(self::SETOR, 'vistoriada');
        $this->pendente = $this->insertDenuncia(self::SETOR, 'pendente');
        DB::table('denuncias')->where('id', $this->pendente)->update([
            'foto_path' => 'denuncias/0b6e.jpg',
            'criado_em' => '2026-11-29 18:30:00+00',
            'geom' => DB::raw('ST_SetSRID(ST_MakePoint(-50.12345678, -21.29876543), 4326)'),
        ]);
    }

    public function test_returns_a_feature_collection_of_points_with_the_contract_properties(): void
    {
        $response = $this->getJson('/api/v1/denuncias');

        $response->assertOk()->assertExactJsonStructure([
            'type',
            'features' => ['*' => ['type', 'geometry' => ['type', 'coordinates'], 'properties' => DenunciaFeatureResource::PROPERTIES]],
        ]);
        $response->assertJsonPath('type', 'FeatureCollection');
    }

    public function test_formats_each_denuncia_without_the_foto_or_internal_columns(): void
    {
        $feature = $this->getJson('/api/v1/denuncias?status=pendente')->json('features.0');

        $this->assertSame([
            'type' => 'Feature',
            'geometry' => ['type' => 'Point', 'coordinates' => [-50.123457, -21.298765]],
            'properties' => [
                'id' => $this->pendente,
                'cd_setor' => self::SETOR,
                'descricao' => 'Água parada no quintal',
                'status' => 'pendente',
                'criado_em' => '2026-11-29T18:30:00Z',
                'tem_foto' => true,
            ],
        ], $feature);
    }

    /**
     * @param  list<string>  $ids
     */
    #[DataProvider('filtros')]
    public function test_filters_by_status_and_orders_by_id(string $query, array $ids): void
    {
        $esperados = array_map(fn (string $id): int => $this->{$id}, $ids);

        $features = $this->getJson('/api/v1/denuncias'.$query)->json('features');

        $this->assertSame($esperados, array_column(array_column($features, 'properties'), 'id'));
    }

    /**
     * @return array<string, array{string, list<string>}>
     */
    public static function filtros(): array
    {
        return [
            'sem filtro' => ['', ['vistoriada', 'pendente']],
            'pendente' => ['?status=pendente', ['pendente']],
            'vistoriada' => ['?status=vistoriada', ['vistoriada']],
        ];
    }

    public function test_tem_foto_is_false_without_foto(): void
    {
        $this->getJson('/api/v1/denuncias?status=vistoriada')->assertJsonPath('features.0.properties.tem_foto', false);
    }

    public function test_rejects_an_unknown_status_with_the_contract_error(): void
    {
        $this->getJson('/api/v1/denuncias?status=aberta')->assertStatus(422)->assertExactJson([
            'erro' => 'validacao',
            'mensagem' => 'Dados inválidos: status.',
            'campos' => ['status' => ['inválido: aberta; esperado pendente ou vistoriada']],
        ]);
    }
}
