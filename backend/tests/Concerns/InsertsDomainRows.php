<?php

namespace Tests\Concerns;

use Illuminate\Contracts\Database\Query\Expression;
use Illuminate\Support\Facades\DB;

trait InsertsDomainRows
{
    protected function insertSetor(string $cdSetor, string $rotulo, float $westLon, int $domicilios, string $risco): void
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

    protected function point(float $lon, float $lat): Expression
    {
        return DB::raw(sprintf('ST_SetSRID(ST_MakePoint(%F, %F), 4326)', $lon, $lat));
    }
}
