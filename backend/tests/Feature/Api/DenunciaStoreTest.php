<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\BuildsPhotos;
use Tests\Concerns\InsertsDomainRows;
use Tests\TestCase;

class DenunciaStoreTest extends TestCase
{
    use BuildsPhotos;
    use InsertsDomainRows;
    use RefreshDatabase;

    private const SETOR = '350650805000001';

    private const AGORA = '2026-11-30 13:45:00';

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo(self::AGORA);
        Storage::fake('public');
        $this->insertSetor(self::SETOR, 'Setor Centro', -50.3500, 100, '0.9000');
    }

    public function test_registers_denuncia_and_returns_id_and_cd_setor(): void
    {
        $response = $this->postDenuncia();

        $response->assertCreated()->assertExactJson([
            'id' => $this->onlyDenunciaId(),
            'cd_setor' => self::SETOR,
            'duplicada' => false,
        ]);
    }

    public function test_server_sets_status_origem_and_criado_em_ignoring_the_client(): void
    {
        $this->postDenuncia([
            'status' => 'vistoriada',
            'origem' => 'simulado',
            'criado_em' => '2020-01-01 00:00:00',
            'visita_id' => '1',
        ])->assertCreated();

        $denuncia = DB::selectOne('SELECT cd_setor, status, origem, criado_em, visita_id, foto_path, descricao,'
            .' ST_X(geom) AS lon, ST_Y(geom) AS lat FROM denuncias');
        $this->assertSame('pendente', $denuncia->status);
        $this->assertSame('cidadao', $denuncia->origem);
        $this->assertSame('2026-11-30 13:45:00+00', $denuncia->criado_em);
        $this->assertNull($denuncia->visita_id);
        $this->assertNull($denuncia->foto_path);
        $this->assertSame('Pneu com água parada no terreno', $denuncia->descricao);
        $this->assertEqualsWithDelta(-50.345, $denuncia->lon, 0.0000001);
        $this->assertEqualsWithDelta(-21.295, $denuncia->lat, 0.0000001);
    }

    public function test_masks_phone_and_email_in_the_descricao_before_storing(): void
    {
        $this->postDenuncia(['descricao' => 'Liga (18) 99876-5432 ou escreve para joao.silva@email.com.br'])->assertCreated();

        $this->assertSame('Liga [telefone removido] ou escreve para [e-mail removido]', DB::table('denuncias')->value('descricao'));
    }

    public function test_stores_foto_on_the_public_disk_without_exif(): void
    {
        $foto = UploadedFile::fake()->createWithContent('foto.jpg', $this->jpegWithExif(20, 10));

        $this->postDenuncia(['foto' => $foto])->assertCreated();

        $fotoPath = (string) DB::table('denuncias')->value('foto_path');
        $this->assertMatchesRegularExpression('#^denuncias/[0-9a-f-]{36}\.jpg$#', $fotoPath);
        $stored = Storage::disk('public')->get($fotoPath);
        $this->assertStringNotContainsString('GPS-SECRETO', $stored);
        $this->assertStringNotContainsString("Exif\0\0", $stored);
    }

    public function test_rejects_location_outside_the_setores(): void
    {
        $mensagem = 'fora dos setores carregados: lat -21.4, lon -50.5; esperado ponto dentro de um setor';

        $this->postDenuncia(['lat' => '-21.4', 'lon' => '-50.5'])->assertStatus(422)->assertExactJson([
            'erro' => 'validacao',
            'mensagem' => 'Dados inválidos: lat, lon.',
            'campos' => ['lat' => [$mensagem], 'lon' => [$mensagem]],
        ]);
        $this->assertSame(0, DB::table('denuncias')->count());
    }

    public function test_rejects_missing_required_fields(): void
    {
        $response = $this->postJson('/api/v1/denuncias', []);

        $response->assertStatus(422)->assertJsonPath('mensagem', 'Dados inválidos: lat, lon, descricao.');
        $this->assertFieldErrors($response, array_fill_keys(['lat', 'lon', 'descricao'], ['obrigatório']));
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @param  array<string, list<string>>  $campos
     */
    #[DataProvider('invalidDenuncias')]
    public function test_rejects_invalid_values_with_the_received_value_and_the_expected_format(array $overrides, array $campos): void
    {
        $this->assertFieldErrors($this->postDenuncia($overrides), $campos);
        $this->assertSame(0, DB::table('denuncias')->count());
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    /**
     * @return array<string, array{array<string, mixed>, array<string, list<string>>}>
     */
    public static function invalidDenuncias(): array
    {
        return [
            'descricao só com espaços' => [['descricao' => '   '], ['descricao' => ['obrigatório']]],
            // Regressão: em Latin-1 (curl no Windows), a máscara de contato apagava o texto inteiro sem erro.
            'descricao fora de UTF-8' => [['descricao' => "Caixa d'\xE1gua aberta"], ['descricao' => ['inválido: texto com codificação inválida; esperado UTF-8']]],
            'descricao longa' => [['descricao' => str_repeat('á', 501)], ['descricao' => ['inválido: texto com mais de 500 caracteres; esperado até 500']]],
            'lat não numérica' => [['lat' => 'abc'], ['lat' => ['inválido: abc; esperado número entre -90 e 90']]],
            'lon fora do intervalo' => [['lon' => '-200'], ['lon' => ['inválido: -200; esperado número entre -180 e 180']]],
        ];
    }

    public function test_accepts_descricao_with_500_characters(): void
    {
        $this->postDenuncia(['descricao' => str_repeat('á', 500)])->assertCreated();
    }

    public function test_rejects_foto_larger_than_5_mb(): void
    {
        $foto = UploadedFile::fake()->image('foto.jpg', 10, 10)->size(5121);

        $response = $this->postDenuncia(['foto' => $foto]);

        $this->assertFieldErrors($response, ['foto' => ['inválido: arquivo maior que 5 MB; esperado jpeg, png ou webp de até 5 MB']]);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_rejects_foto_above_16_megapixels_before_decoding_it(): void
    {
        $foto = UploadedFile::fake()->createWithContent('foto.jpg', $this->jpegWithExif(4100, 4100));

        $response = $this->postDenuncia(['foto' => $foto]);

        $this->assertFieldErrors($response, ['foto' => ['inválido: imagem com 16,8 MP (4100 × 4100 px); esperado até 16 MP']]);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_rejects_file_that_is_not_an_image(): void
    {
        $foto = UploadedFile::fake()->create('foto.gif', 10, 'image/gif');

        $response = $this->postDenuncia(['foto' => $foto]);

        $this->assertFieldErrors($response, ['foto' => ['inválido: arquivo não é jpeg, png ou webp; esperado jpeg, png ou webp de até 5 MB']]);
    }

    public function test_limits_to_5_requests_per_minute_with_the_contract_error(): void
    {
        for ($tentativa = 1; $tentativa <= 5; $tentativa++) {
            $this->postJson('/api/v1/denuncias', [])->assertStatus(422);
        }

        $this->postJson('/api/v1/denuncias', [])->assertStatus(429)->assertHeader('Retry-After', '60')->assertExactJson([
            'erro' => 'limite_taxa',
            'mensagem' => 'Limite de requisições excedido; tente de novo em 60 segundos.',
        ]);
    }

    public function test_limits_to_30_requests_per_hour(): void
    {
        for ($minuto = 0; $minuto < 6; $minuto++) {
            for ($tentativa = 1; $tentativa <= 5; $tentativa++) {
                $this->postJson('/api/v1/denuncias', [])->assertStatus(422);
            }
            $this->travel(61)->seconds();
        }

        $response = $this->postJson('/api/v1/denuncias', []);

        $response->assertStatus(429)->assertJsonPath('erro', 'limite_taxa');
        $this->assertGreaterThan(60, (int) $response->headers->get('Retry-After'));
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function postDenuncia(array $overrides = []): TestResponse
    {
        return $this->post('/api/v1/denuncias', [
            'lat' => '-21.295',
            'lon' => '-50.345',
            'descricao' => 'Pneu com água parada no terreno',
            ...$overrides,
        ], ['Accept' => 'application/json']);
    }

    /**
     * @param  array<string, list<string>>  $campos
     */
    private function assertFieldErrors(TestResponse $response, array $campos): void
    {
        $response->assertStatus(422)->assertJsonPath('erro', 'validacao');
        $this->assertSame($campos, $response->json('campos'));
    }

    private function onlyDenunciaId(): int
    {
        return (int) DB::table('denuncias')->sole()->id;
    }
}
