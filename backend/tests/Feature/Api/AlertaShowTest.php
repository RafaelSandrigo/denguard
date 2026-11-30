<?php

namespace Tests\Feature\Api;

use App\Http\Resources\AlertaResource;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AlertaShowTest extends TestCase
{
    use RefreshDatabase;

    private const BIRIGUI = '3506508';

    private const OUTRO_MUNICIPIO = '9999999';

    private const SE_ATUAL = 202647;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo(CarbonImmutable::parse('2026-11-30 12:00:00', 'UTC'));
    }

    public function test_returns_the_contract_structure(): void
    {
        $this->insertSemanas(self::BIRIGUI, 14);
        $this->insertPrevisao(self::BIRIGUI, ['2026-11-30']);

        $this->getJson('/api/v1/alerta')->assertOk()->assertExactJsonStructure([
            ...AlertaResource::ALERTA_FIELDS,
            'historico' => ['*' => AlertaResource::HISTORICO_FIELDS],
            'previsao' => ['*' => AlertaResource::PREVISAO_FIELDS],
        ]);
    }

    public function test_returns_the_most_recent_week_with_contract_types(): void
    {
        $this->insertSemanas(self::BIRIGUI, 3);

        $this->getJson('/api/v1/alerta')
            ->assertJsonPath('geocode', self::BIRIGUI)
            ->assertJsonPath('municipio', 'Birigui')
            ->assertJsonPath('se', self::SE_ATUAL)
            ->assertJsonPath('data_ini_se', '2026-11-22')
            ->assertJsonPath('nivel', 3)
            ->assertJsonPath('casos_est', 12.0)
            ->assertJsonPath('rt', 1.2)
            ->assertJsonPath('tendencia', 'subindo');
    }

    public function test_historico_has_the_12_previous_weeks_most_recent_first(): void
    {
        $this->insertSemanas(self::BIRIGUI, 14);

        $historico = $this->getJson('/api/v1/alerta')->json('historico');

        $this->assertSame(range(self::SE_ATUAL - 1, self::SE_ATUAL - 12), array_column($historico, 'se'));
        $this->assertSame(['se' => self::SE_ATUAL - 1, 'casos_est' => 11.0, 'nivel' => 3], $historico[0]);
    }

    public function test_historico_has_fewer_weeks_when_fewer_are_loaded(): void
    {
        $this->insertSemanas(self::BIRIGUI, 1);

        $this->getJson('/api/v1/alerta')->assertJsonPath('historico', []);
    }

    public function test_previsao_starts_today_in_the_municipio_timezone(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-01 02:00:00', 'UTC'));
        $this->insertSemanas(self::BIRIGUI, 1);
        $this->insertPrevisao(self::BIRIGUI, ['2026-12-01', '2026-11-29', '2026-11-30']);

        $previsao = $this->getJson('/api/v1/alerta')->json('previsao');

        $this->assertSame(['2026-11-30', '2026-12-01'], array_column($previsao, 'data'));
        $this->assertSame(['data' => '2026-11-30', 'temp_min' => 21.0, 'temp_max' => 33.5, 'precip_mm' => null], $previsao[0]);
    }

    public function test_ignores_other_municipios(): void
    {
        $this->insertSemanas(self::BIRIGUI, 2);
        $this->insertSemanas(self::OUTRO_MUNICIPIO, 5);
        $this->insertPrevisao(self::OUTRO_MUNICIPIO, ['2026-11-30']);

        $this->getJson('/api/v1/alerta')
            ->assertJsonPath('geocode', self::BIRIGUI)
            ->assertJsonCount(1, 'historico')
            ->assertJsonPath('previsao', []);
    }

    public function test_returns_404_with_the_contract_error_without_alerta(): void
    {
        $this->insertSemanas(self::OUTRO_MUNICIPIO, 1);

        $this->getJson('/api/v1/alerta')->assertNotFound()->assertExactJson([
            'erro' => 'nao_encontrado',
            'mensagem' => 'Nenhum alerta carregado para o município 3506508.',
        ]);
    }

    private function insertSemanas(string $geocode, int $quantidade): void
    {
        for ($offset = 0; $offset < $quantidade; $offset++) {
            DB::table('alertas_cidade')->insert([
                'geocode' => $geocode,
                'municipio' => $geocode === self::BIRIGUI ? 'Birigui' : 'Outro',
                'se' => self::SE_ATUAL - $offset,
                'data_ini_se' => CarbonImmutable::parse('2026-11-22')->subWeeks($offset)->toDateString(),
                'nivel' => 3,
                'casos' => 10,
                'casos_est' => sprintf('%.2f', 12 - $offset),
                'rt' => '1.2000',
            ]);
        }
    }

    /**
     * @param  list<string>  $dias
     */
    private function insertPrevisao(string $geocode, array $dias): void
    {
        foreach ($dias as $dia) {
            DB::table('clima_previsao')->insert([
                'geocode' => $geocode,
                'data' => $dia,
                'temp_min' => '21.00',
                'temp_max' => '33.50',
                'precip_mm' => null,
            ]);
        }
    }
}
