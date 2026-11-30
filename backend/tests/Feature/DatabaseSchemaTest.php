<?php

namespace Tests\Feature;

use Illuminate\Contracts\Database\Query\Expression;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DatabaseSchemaTest extends TestCase
{
    use RefreshDatabase;

    private const VERIFICATION_SQL_PATH = '../docs/db/03_testes.sql';

    protected function setUp(): void
    {
        parent::setUp();

        $this->insertSetores();
        $this->insertPontoEstrategico();
        $this->insertVisitasWithFoco();
        $this->insertAlertaCidade();
    }

    public function test_every_verification_query_returns_no_rows(): void
    {
        $queries = $this->verificationQueries();

        $this->assertCount(11, $queries);
        foreach ($queries as $query) {
            $this->assertSame([], DB::select($query), "Verificação falhou: {$query}");
        }
    }

    public function test_view_returns_one_row_per_setor(): void
    {
        $viewSetores = DB::table('prioridade_setor')->orderBy('cd_setor')->pluck('cd_setor')->all();
        $setores = DB::table('setores')->orderBy('cd_setor')->pluck('cd_setor')->all();

        $this->assertSame($setores, $viewSetores);
    }

    public function test_setor_without_visita_uses_c_risco_as_c_foco(): void
    {
        $row = DB::table('prioridade_setor')->where('cd_setor', '350650805000001')->first();

        $this->assertTrue($row->foco_estimado);
        $this->assertSame($row->c_risco, $row->c_foco);
    }

    public function test_setor_with_visitas_uses_indice_foco(): void
    {
        $row = DB::table('prioridade_setor')->where('cd_setor', '350650805000003')->first();

        $this->assertFalse($row->foco_estimado);
        $this->assertSame(2, $row->imoveis_trabalhados_30d);
        $this->assertSame('0.5000', $row->indice_foco_30d);
    }

    private function verificationQueries(): array
    {
        $sql = file_get_contents(base_path(self::VERIFICATION_SQL_PATH));
        $this->assertIsString($sql, 'Arquivo de verificação ausente: '.base_path(self::VERIFICATION_SQL_PATH));

        $statements = array_map('trim', explode(';', $sql));

        return array_values(array_filter(
            $statements,
            fn (string $statement): bool => preg_match("/^SELECT\s+'[^']*'\s+AS\s+falha\b/i", $statement) === 1,
        ));
    }

    private function insertSetores(): void
    {
        $this->insertSetor('350650805000001', 'Setor Centro', -50.3500, 120, '0.9000');
        $this->insertSetor('350650805000002', 'Setor Industrial', -50.3400, 0, '0.5000');
        $this->insertSetor('350650805000003', 'Setor Jardim', -50.3300, 4, '0.2000');
    }

    private function insertSetor(string $cdSetor, string $rotulo, float $westLon, int $domicilios, string $risco): void
    {
        DB::table('setores')->insert([
            'cd_setor' => $cdSetor,
            'rotulo' => $rotulo,
            'geom' => DB::raw(sprintf('ST_Multi(ST_MakeEnvelope(%F, -21.3000, %F, -21.2900, 4326))', $westLon, $westLon + 0.01)),
            'domicilios' => $domicilios,
            'area_km2' => '1.1500',
            'pct_agua_inadequada' => '0.1000',
            'pct_lixo_sem_coleta' => '0.0500',
            'densidade_hab_km2' => '350.00',
            'risco_estrutural' => $risco,
        ]);
    }

    private function insertPontoEstrategico(): void
    {
        DB::table('pontos_estrategicos')->insert([
            'id_externo' => str_repeat('a', 64),
            'nome' => 'Borracharia Centro',
            'categoria' => 'borracharia',
            'origem' => 'manual',
            'geom' => $this->point(-50.3450, -21.2950),
            'precisao_geo' => 'manual',
            'cd_setor' => '350650805000001',
        ]);
    }

    private function insertVisitasWithFoco(): void
    {
        $visitaComFoco = $this->insertVisitaTrabalhada(true);
        $this->insertVisitaTrabalhada(false);

        DB::table('focos')->insert(['visita_id' => $visitaComFoco, 'tipo_deposito' => 'B', 'quantidade' => 2]);
    }

    private function insertVisitaTrabalhada(bool $temFoco): int
    {
        return DB::table('visitas')->insertGetId([
            'cd_setor' => '350650805000003',
            'tipo_imovel' => 'residencia',
            'situacao' => 'trabalhado',
            'tem_foco' => $temFoco,
            'agente' => 'Agente Teste',
            'geom' => $this->point(-50.3250, -21.2950),
            'visitado_em' => now()->subDay(),
            'origem' => 'campo',
        ]);
    }

    private function insertAlertaCidade(): void
    {
        DB::table('alertas_cidade')->insert([
            'geocode' => '3506508',
            'municipio' => 'Birigui',
            'se' => 202647,
            'data_ini_se' => '2026-11-22',
            'nivel' => 3,
            'casos_est' => '12.50',
            'rt' => '1.2000',
        ]);
    }

    private function point(float $lon, float $lat): Expression
    {
        return DB::raw(sprintf('ST_SetSRID(ST_MakePoint(%F, %F), 4326)', $lon, $lat));
    }
}
