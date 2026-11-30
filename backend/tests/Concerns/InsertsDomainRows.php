<?php

namespace Tests\Concerns;

use Illuminate\Contracts\Database\Query\Expression;
use Illuminate\Support\Facades\DB;

trait InsertsDomainRows
{
    protected function insertSetor(string $cdSetor, string $rotulo, float $westLon, int $domicilios, string $risco): void
    {
        $this->insertSetorAt($cdSetor, $rotulo, $westLon, -21.3000, $domicilios, $risco);
    }

    /**
     * Setor quadrado de 0,01 grau com o canto sudoeste em (westLon, southLat).
     */
    protected function insertSetorAt(string $cdSetor, string $rotulo, float $westLon, float $southLat, int $domicilios, string $risco): void
    {
        $envelope = sprintf('ST_Multi(ST_MakeEnvelope(%F, %F, %F, %F, 4326))', $westLon, $southLat, $westLon + 0.01, $southLat + 0.01);

        DB::table('setores')->insert([
            'cd_setor' => $cdSetor,
            'rotulo' => $rotulo,
            'geom' => DB::raw($envelope),
            'domicilios' => $domicilios,
            'area_km2' => '1.1500',
            'pct_agua_inadequada' => '0.1000',
            'pct_lixo_sem_coleta' => '0.0500',
            'densidade_hab_km2' => '350.00',
            'risco_estrutural' => $risco,
        ]);
    }

    protected function insertVisita(string $cdSetor, string $origem, string $visitadoEm): int
    {
        return DB::table('visitas')->insertGetId([
            'cd_setor' => $cdSetor,
            'tipo_imovel' => 'residencia',
            'situacao' => 'trabalhado',
            'tem_foco' => false,
            'agente' => 'Agente Teste',
            'geom' => $this->point(-50.3450, -21.2950),
            'visitado_em' => $visitadoEm,
            'origem' => $origem,
        ]);
    }

    /**
     * @param  array<string, string|bool|Expression|null>  $overrides
     */
    protected function insertPontoEstrategicoWith(array $overrides): int
    {
        return DB::table('pontos_estrategicos')->insertGetId([
            'id_externo' => hash('sha256', uniqid('pe', true)),
            'nome' => 'Borracharia Teste',
            'categoria' => 'borracharia',
            'cnae' => '4520006',
            'origem' => 'cnpj',
            'endereco' => 'Rua Teste, 123',
            'geom' => $this->point(-50.3450, -21.2950),
            'precisao_geo' => 'endereco',
            ...$overrides,
        ]);
    }

    protected function insertVisitaPontoEstrategico(int $pontoEstrategicoId, string $cdSetor, string $visitadoEm): void
    {
        DB::table('visitas')->insert([
            'cd_setor' => $cdSetor,
            'ponto_estrategico_id' => $pontoEstrategicoId,
            'tipo_imovel' => 'ponto_estrategico',
            'situacao' => 'trabalhado',
            'agente' => 'Agente Teste',
            'geom' => $this->point(-50.3450, -21.2950),
            'visitado_em' => $visitadoEm,
            'origem' => 'campo',
        ]);
    }

    protected function insertDenuncia(string $cdSetor, string $status): int
    {
        return DB::table('denuncias')->insertGetId([
            'cd_setor' => $cdSetor,
            'geom' => $this->point(-50.3450, -21.2950),
            'descricao' => 'Água parada no quintal',
            'status' => $status,
            'origem' => 'cidadao',
        ]);
    }

    protected function point(float $lon, float $lat): Expression
    {
        return DB::raw(sprintf('ST_SetSRID(ST_MakePoint(%F, %F), 4326)', $lon, $lat));
    }
}
