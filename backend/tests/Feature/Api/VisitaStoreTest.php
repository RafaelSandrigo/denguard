<?php

namespace Tests\Feature\Api;

use App\Models\PrioridadeSetor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\BuildsPhotos;
use Tests\Concerns\InsertsDomainRows;
use Tests\TestCase;

class VisitaStoreTest extends TestCase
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

    public function test_registers_visita_and_returns_the_updated_setor(): void
    {
        $response = $this->postVisita(['visitado_em' => '2020-01-01 00:00:00', 'origem' => 'simulado']);

        $setor = PrioridadeSetor::query()->findOrFail(self::SETOR);
        $response->assertCreated()->assertExactJson([
            'id' => $this->onlyVisitaId(),
            'cd_setor' => self::SETOR,
            'setor' => ['ranking' => $setor->ranking, 'prioridade' => $setor->prioridade],
        ]);
        $this->assertSame(1, $setor->imoveis_trabalhados_30d);
    }

    public function test_uses_server_time_and_campo_origem_ignoring_the_client(): void
    {
        $this->postVisita(['visitado_em' => '2020-01-01 00:00:00', 'origem' => 'simulado'])->assertCreated();

        $visita = DB::selectOne('SELECT origem, visitado_em, ST_X(geom) AS lon, ST_Y(geom) AS lat FROM visitas');
        $this->assertSame('campo', $visita->origem);
        $this->assertSame('2026-11-30 13:45:00+00', $visita->visitado_em);
        $this->assertEqualsWithDelta(-50.345, $visita->lon, 0.0000001);
        $this->assertEqualsWithDelta(-21.295, $visita->lat, 0.0000001);
    }

    public function test_registers_focos_with_default_quantidade(): void
    {
        $this->postVisita([
            'tem_foco' => 'true',
            'focos' => [['tipo_deposito' => 'A2', 'quantidade' => '3'], ['tipo_deposito' => 'B']],
        ])->assertCreated();

        $focos = DB::table('focos')->orderBy('id')->get(['tipo_deposito', 'quantidade', 'foto_path']);
        $this->assertSame([['A2', 3, null], ['B', 1, null]], $focos->map(fn ($foco) => array_values((array) $foco))->all());
        $this->assertTrue((bool) DB::table('visitas')->value('tem_foco'));
    }

    public function test_stores_foto_on_the_public_disk_without_exif(): void
    {
        $foto = UploadedFile::fake()->createWithContent('foto.jpg', $this->jpegWithExif(20, 10, 1));

        $this->postVisita(['tem_foco' => 'true', 'focos' => [['tipo_deposito' => 'B', 'foto' => $foto]]])->assertCreated();

        $fotoPath = (string) DB::table('focos')->value('foto_path');
        $this->assertMatchesRegularExpression('#^focos/[0-9a-f-]{36}\.jpg$#', $fotoPath);
        $stored = Storage::disk('public')->get($fotoPath);
        $this->assertStringNotContainsString('GPS-SECRETO', $stored);
        $this->assertStringNotContainsString("Exif\0\0", $stored);
        $this->assertSame([20, 10], array_slice(getimagesizefromstring($stored), 0, 2));
    }

    public function test_applies_exif_orientation_before_discarding_it(): void
    {
        $foto = UploadedFile::fake()->createWithContent('foto.jpg', $this->jpegWithExif(20, 10, 6));

        $this->postVisita(['tem_foco' => 'true', 'focos' => [['tipo_deposito' => 'B', 'foto' => $foto]]])->assertCreated();

        $stored = Storage::disk('public')->get((string) DB::table('focos')->value('foto_path'));
        $this->assertSame([10, 20], array_slice(getimagesizefromstring($stored), 0, 2));
    }

    public function test_keeps_png_and_webp_formats(): void
    {
        $this->postVisita(['tem_foco' => 'true', 'focos' => [
            ['tipo_deposito' => 'B', 'foto' => UploadedFile::fake()->image('a.png', 8, 8)],
            ['tipo_deposito' => 'C', 'foto' => UploadedFile::fake()->image('b.webp', 8, 8)],
        ]])->assertCreated();

        $paths = DB::table('focos')->orderBy('id')->pluck('foto_path')->all();
        $this->assertStringEndsWith('.png', $paths[0]);
        $this->assertStringEndsWith('.webp', $paths[1]);
    }

    public function test_links_the_ponto_estrategico(): void
    {
        $pontoId = $this->insertPontoEstrategicoWith(['cd_setor' => self::SETOR]);

        $this->postVisita(['tipo_imovel' => 'ponto_estrategico', 'ponto_estrategico_id' => (string) $pontoId])->assertCreated();

        $this->assertSame($pontoId, DB::table('visitas')->value('ponto_estrategico_id'));
    }

    public function test_marks_the_denuncia_as_vistoriada(): void
    {
        $denunciaId = $this->insertDenuncia(self::SETOR, 'pendente');

        $this->postVisita(['denuncia_id' => (string) $denunciaId])->assertCreated();

        $denuncia = DB::table('denuncias')->where('id', $denunciaId)->first();
        $this->assertSame('vistoriada', $denuncia->status);
        $this->assertSame($this->onlyVisitaId(), $denuncia->visita_id);
    }

    public function test_rejects_location_outside_the_setores(): void
    {
        $mensagem = 'fora dos setores carregados: lat -21.4, lon -50.5; esperado ponto dentro de um setor';

        $this->postVisita(['lat' => '-21.4', 'lon' => '-50.5'])->assertStatus(422)->assertExactJson([
            'erro' => 'validacao',
            'mensagem' => 'Dados inválidos: lat, lon.',
            'campos' => ['lat' => [$mensagem], 'lon' => [$mensagem]],
        ]);
        $this->assertSame(0, DB::table('visitas')->count());
    }

    public function test_rejects_foto_larger_than_5_mb(): void
    {
        $foto = UploadedFile::fake()->image('foto.jpg', 10, 10)->size(5121);

        $response = $this->postVisita(['tem_foco' => 'true', 'focos' => [['tipo_deposito' => 'B', 'foto' => $foto]]]);

        $this->assertFieldErrors($response, ['focos.0.foto' => ['inválido: arquivo maior que 5 MB; esperado jpeg, png ou webp de até 5 MB']]);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_rejects_missing_required_fields(): void
    {
        $response = $this->postJson('/api/v1/visitas', []);

        $response->assertStatus(422)->assertJsonPath('mensagem', 'Dados inválidos: lat, lon, tipo_imovel, situacao, tem_foco, agente.');
        $this->assertFieldErrors($response, array_fill_keys(['lat', 'lon', 'tipo_imovel', 'situacao', 'tem_foco', 'agente'], ['obrigatório']));
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @param  array<string, list<string>>  $campos
     */
    #[DataProvider('invalidVisitas')]
    public function test_rejects_invalid_values_with_the_received_value_and_the_expected_format(array $overrides, array $campos): void
    {
        $this->assertFieldErrors($this->postVisita($overrides), $campos);
        $this->assertSame(0, DB::table('visitas')->count());
    }

    /**
     * @return array<string, array{array<string, mixed>, array<string, list<string>>}>
     */
    public static function invalidVisitas(): array
    {
        $foco = ['tipo_deposito' => 'B'];

        return [
            'lat não numérica' => [['lat' => 'abc'], ['lat' => ['inválido: abc; esperado número entre -90 e 90']]],
            'lon fora do intervalo' => [['lon' => '-200'], ['lon' => ['inválido: -200; esperado número entre -180 e 180']]],
            'tipo_imovel' => [['tipo_imovel' => 'casa'], ['tipo_imovel' => ['inválido: casa; esperado residencia, comercio, terreno_baldio, ponto_estrategico ou outro']]],
            'situacao' => [['situacao' => 'aberto'], ['situacao' => ['inválido: aberto; esperado trabalhado, fechado ou recusado']]],
            'tem_foco' => [['tem_foco' => 'sim'], ['tem_foco' => ['inválido: sim; esperado true ou false']]],
            'agente longo' => [['agente' => str_repeat('a', 101)], ['agente' => ['inválido: texto com mais de 100 caracteres; esperado até 100']]],
            'tem_foco sem focos' => [['tem_foco' => 'true'], ['focos' => ['obrigatório quando tem_foco é true']]],
            'focos sem tem_foco' => [['focos' => [$foco]], ['focos' => ['inválido: focos enviados; esperado nenhum foco quando tem_foco é false']]],
            'foco em imóvel fechado' => [['situacao' => 'fechado', 'tem_foco' => 'true', 'focos' => [$foco]], ['tem_foco' => ['inválido: true; esperado false quando situacao é fechado']]],
            'mais de 3 focos' => [['tem_foco' => 'true', 'focos' => array_fill(0, 4, $foco)], ['focos' => ['inválido: mais de 3 focos; esperado até 3']]],
            'tipo_deposito' => [['tem_foco' => 'true', 'focos' => [['tipo_deposito' => 'Z']]], ['focos.0.tipo_deposito' => ['inválido: Z; esperado A1, A2, B, C, D1, D2 ou E']]],
            'tipo_deposito ausente' => [['tem_foco' => 'true', 'focos' => [['quantidade' => '2']]], ['focos.0.tipo_deposito' => ['obrigatório']]],
            'quantidade zero' => [['tem_foco' => 'true', 'focos' => [['tipo_deposito' => 'B', 'quantidade' => '0']]], ['focos.0.quantidade' => ['inválido: 0; esperado inteiro entre 1 e 999']]],
            'ponto estratégico sem id' => [['tipo_imovel' => 'ponto_estrategico'], ['ponto_estrategico_id' => ['obrigatório quando tipo_imovel é ponto_estrategico']]],
            'id de ponto em residência' => [['ponto_estrategico_id' => '1'], ['ponto_estrategico_id' => ['inválido: 1; esperado só quando tipo_imovel é ponto_estrategico']]],
            'id de ponto não numérico' => [['tipo_imovel' => 'ponto_estrategico', 'ponto_estrategico_id' => 'x'], ['ponto_estrategico_id' => ['inválido: x; esperado número inteiro']]],
            'ponto inexistente' => [['tipo_imovel' => 'ponto_estrategico', 'ponto_estrategico_id' => '999'], ['ponto_estrategico_id' => ['inválido: 999; esperado id de ponto estratégico ativo e sem MEI']]],
            'denúncia inexistente' => [['denuncia_id' => '999'], ['denuncia_id' => ['inválido: 999; esperado id de denúncia pendente']]],
        ];
    }

    public function test_rejects_inactive_and_mei_pontos_estrategicos(): void
    {
        $inativo = $this->insertPontoEstrategicoWith(['cd_setor' => self::SETOR, 'ativo' => false]);
        $mei = $this->insertPontoEstrategicoWith(['cd_setor' => self::SETOR, 'mei' => true, 'geom' => null, 'endereco' => null]);

        foreach ([$inativo, $mei] as $pontoId) {
            $response = $this->postVisita(['tipo_imovel' => 'ponto_estrategico', 'ponto_estrategico_id' => (string) $pontoId]);
            $this->assertFieldErrors($response, ['ponto_estrategico_id' => ["inválido: {$pontoId}; esperado id de ponto estratégico ativo e sem MEI"]]);
        }
    }

    public function test_rejects_denuncia_already_vistoriada(): void
    {
        $denunciaId = $this->insertDenuncia(self::SETOR, 'vistoriada');

        $response = $this->postVisita(['denuncia_id' => (string) $denunciaId]);

        $this->assertFieldErrors($response, ['denuncia_id' => ["inválido: {$denunciaId}; esperado id de denúncia pendente"]]);
    }

    public function test_rejects_foto_above_16_megapixels_before_decoding_it(): void
    {
        $foto = UploadedFile::fake()->createWithContent('foto.jpg', $this->jpegWithExif(4100, 4100));

        $response = $this->postVisita(['tem_foco' => 'true', 'focos' => [['tipo_deposito' => 'B', 'foto' => $foto]]]);

        $this->assertFieldErrors($response, ['focos.0.foto' => ['inválido: imagem com 16,8 MP (4100 × 4100 px); esperado até 16 MP']]);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_rejects_file_that_is_not_an_image(): void
    {
        $foto = UploadedFile::fake()->create('foto.gif', 10, 'image/gif');

        $response = $this->postVisita(['tem_foco' => 'true', 'focos' => [['tipo_deposito' => 'B', 'foto' => $foto]]]);

        $this->assertFieldErrors($response, ['focos.0.foto' => ['inválido: arquivo não é jpeg, png ou webp; esperado jpeg, png ou webp de até 5 MB']]);
    }

    public function test_limits_to_30_requests_per_minute_with_the_contract_error(): void
    {
        for ($tentativa = 1; $tentativa <= 30; $tentativa++) {
            $this->postJson('/api/v1/visitas', [])->assertStatus(422);
        }

        $this->postJson('/api/v1/visitas', [])->assertStatus(429)->assertHeader('Retry-After', '60')->assertExactJson([
            'erro' => 'limite_taxa',
            'mensagem' => 'Limite de requisições excedido; tente de novo em 60 segundos.',
        ]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function postVisita(array $overrides = []): TestResponse
    {
        return $this->post('/api/v1/visitas', [
            'lat' => '-21.295',
            'lon' => '-50.345',
            'tipo_imovel' => 'residencia',
            'situacao' => 'trabalhado',
            'tem_foco' => 'false',
            'agente' => 'Agente Teste',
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

    private function onlyVisitaId(): int
    {
        return (int) DB::table('visitas')->sole()->id;
    }
}
