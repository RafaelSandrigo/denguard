<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\BuildsPhotos;
use Tests\Concerns\InsertsDomainRows;
use Tests\TestCase;

/**
 * Proteção do POST /denuncias contra cadastro em massa: honeypot, duplicata por proximidade e teto por setor.
 */
class DenunciaAntiAbusoTest extends TestCase
{
    use BuildsPhotos;
    use InsertsDomainRows;
    use RefreshDatabase;

    private const SETOR = '350650805000001';

    private const AGORA = '2026-11-30 13:45:00';

    private const LAT = -21.295;

    private const LON = -50.345;

    // 0,0002 grau de latitude são cerca de 22 m; 0,0004 são cerca de 44 m (raio padrão: 30 m).
    private const PERTO = 0.0002;

    private const LONGE = 0.0004;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo(self::AGORA);
        Storage::fake('public');
        $this->insertSetor(self::SETOR, 'Setor Centro', -50.3500, 100, '0.9000');
    }

    public function test_honeypot_filled_stores_nothing_and_answers_like_a_success(): void
    {
        Log::spy();

        $response = $this->postDenuncia(['site' => 'http://spam.example']);

        $response->assertCreated()->assertJsonStructure(['id', 'cd_setor', 'duplicada'])
            ->assertJsonPath('cd_setor', self::SETOR)->assertJsonPath('duplicada', false);
        $this->assertSame(0, DB::table('denuncias')->count());
    }

    public function test_honeypot_logs_a_warning_with_the_ip_but_not_the_field_content(): void
    {
        Log::spy();

        $this->postDenuncia(['site' => 'http://spam.example']);

        Log::shouldHaveReceived('warning')->once()->with('denuncia.honeypot', ['ip' => '127.0.0.1']);
    }

    public function test_honeypot_does_not_store_the_foto(): void
    {
        $foto = UploadedFile::fake()->createWithContent('foto.jpg', $this->jpegWithExif(20, 10));

        $this->postDenuncia(['site' => 'x', 'foto' => $foto])->assertCreated();

        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_honeypot_does_not_hide_validation_errors(): void
    {
        $this->postDenuncia(['site' => 'x', 'descricao' => '   '])->assertStatus(422);
    }

    public function test_accepts_request_without_the_honeypot_field_and_with_it_empty(): void
    {
        $this->postDenuncia()->assertCreated();
        $this->postDenuncia(['site' => '', 'lat' => (string) (self::LAT + self::LONGE * 2)])->assertCreated();

        $this->assertSame(2, DB::table('denuncias')->count());
    }

    public function test_returns_the_existing_pendente_denuncia_within_30_meters(): void
    {
        $existenteId = $this->insertDenunciaAt(self::LAT + self::PERTO, self::LON);

        $response = $this->postDenuncia();

        $response->assertOk()->assertExactJson(['id' => $existenteId, 'cd_setor' => self::SETOR, 'duplicada' => true]);
        $this->assertSame(1, DB::table('denuncias')->count());
    }

    public function test_stores_when_the_existing_denuncia_is_farther_than_30_meters(): void
    {
        $this->insertDenunciaAt(self::LAT + self::LONGE, self::LON);

        $this->postDenuncia()->assertCreated()->assertJsonPath('duplicada', false);

        $this->assertSame(2, DB::table('denuncias')->count());
    }

    public function test_stores_when_the_nearby_denuncia_is_older_than_24_hours(): void
    {
        $this->insertDenunciaAt(self::LAT, self::LON, criadoEm: '2026-11-29 13:44:00');

        $this->postDenuncia()->assertCreated();
    }

    public function test_treats_a_nearby_denuncia_from_23_hours_ago_as_duplicate(): void
    {
        $this->insertDenunciaAt(self::LAT, self::LON, criadoEm: '2026-11-29 14:45:00');

        $this->postDenuncia()->assertOk()->assertJsonPath('duplicada', true);
    }

    public function test_stores_when_the_nearby_denuncia_was_already_vistoriada(): void
    {
        $this->insertDenunciaAt(self::LAT, self::LON, status: 'vistoriada');

        $this->postDenuncia()->assertCreated();
    }

    public function test_duplicate_radius_and_window_come_from_the_config(): void
    {
        config(['denguard.denuncias.duplicata.raio_m' => 60]);
        $this->insertDenunciaAt(self::LAT + self::LONGE, self::LON);

        $this->postDenuncia()->assertOk()->assertJsonPath('duplicada', true);
    }

    public function test_duplicate_does_not_store_the_foto(): void
    {
        $this->insertDenunciaAt(self::LAT, self::LON);
        $foto = UploadedFile::fake()->createWithContent('foto.jpg', $this->jpegWithExif(20, 10));

        $this->postDenuncia(['foto' => $foto])->assertOk()->assertJsonPath('duplicada', true);

        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_second_identical_submission_is_a_duplicate_of_the_first(): void
    {
        $primeira = $this->postDenuncia()->assertCreated();

        $this->postDenuncia()->assertOk()->assertExactJson([
            'id' => $primeira->json('id'),
            'cd_setor' => self::SETOR,
            'duplicada' => true,
        ]);
    }

    public function test_rejects_new_denuncias_above_the_setor_ceiling_with_the_contract_error(): void
    {
        config(['denguard.denuncias.teto_por_setor_hora' => 2]);
        $this->postDenunciaAway(1)->assertCreated();
        $this->postDenunciaAway(2)->assertCreated();

        $this->postDenunciaAway(3)->assertStatus(429)->assertHeader('Retry-After', '3600')->assertJsonPath('erro', 'limite_taxa');

        $this->assertSame(2, DB::table('denuncias')->count());
    }

    public function test_ceiling_rejection_does_not_store_the_foto(): void
    {
        config(['denguard.denuncias.teto_por_setor_hora' => 1]);
        $this->postDenunciaAway(1)->assertCreated();
        $foto = UploadedFile::fake()->createWithContent('foto.jpg', $this->jpegWithExif(20, 10));

        $this->postDenunciaAway(2, ['foto' => $foto])->assertStatus(429);

        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_duplicates_do_not_count_toward_the_setor_ceiling(): void
    {
        config(['denguard.denuncias.teto_por_setor_hora' => 2]);
        $this->postDenunciaAway(1)->assertCreated();
        $this->postDenunciaAway(1)->assertOk();
        $this->postDenunciaAway(1)->assertOk();

        $this->postDenunciaAway(2)->assertCreated();
    }

    public function test_ceiling_is_per_setor(): void
    {
        config(['denguard.denuncias.teto_por_setor_hora' => 1]);
        $this->insertSetorAt('350650805000002', 'Setor Norte', -50.3500, -21.2900, 100, '0.5000');
        $this->postDenunciaAway(1)->assertCreated();

        $this->postDenuncia(['lat' => '-21.2850'])->assertCreated();
    }

    public function test_ceiling_resets_after_an_hour(): void
    {
        config(['denguard.denuncias.teto_por_setor_hora' => 1]);
        $this->postDenunciaAway(1)->assertCreated();
        $this->postDenunciaAway(2)->assertStatus(429);

        $this->travel(61)->minutes();

        $this->postDenunciaAway(3)->assertCreated();
    }

    public function test_default_ceiling_is_10_per_setor_per_hour(): void
    {
        $this->assertSame(10, config('denguard.denuncias.teto_por_setor_hora'));
        $this->assertSame(30, config('denguard.denuncias.duplicata.raio_m'));
        $this->assertSame(24, config('denguard.denuncias.duplicata.janela_horas'));
    }

    /**
     * Cada $indice fica 44 m ao norte do anterior: fora do raio de duplicata, no mesmo setor.
     *
     * @param  array<string, mixed>  $overrides
     */
    private function postDenunciaAway(int $indice, array $overrides = []): TestResponse
    {
        return $this->postDenuncia(['lat' => (string) (self::LAT - self::LONGE * $indice), ...$overrides]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function postDenuncia(array $overrides = []): TestResponse
    {
        return $this->post('/api/v1/denuncias', [
            'lat' => (string) self::LAT,
            'lon' => (string) self::LON,
            'descricao' => 'Pneu com água parada no terreno',
            ...$overrides,
        ], ['Accept' => 'application/json']);
    }

    private function insertDenunciaAt(float $lat, float $lon, string $status = 'pendente', string $criadoEm = self::AGORA): int
    {
        return DB::table('denuncias')->insertGetId([
            'cd_setor' => self::SETOR,
            'geom' => $this->point($lon, $lat),
            'descricao' => 'Água parada',
            'status' => $status,
            'origem' => 'cidadao',
            'criado_em' => $criadoEm,
        ]);
    }
}
