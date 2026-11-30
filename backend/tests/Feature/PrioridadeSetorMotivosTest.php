<?php

namespace Tests\Feature;

use App\Models\PrioridadeSetor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PrioridadeSetorMotivosTest extends TestCase
{
    use RefreshDatabase;

    public function test_motivos_survive_commas_quotes_and_braces_from_a_postgres_array(): void
    {
        $motivos = ['risco estrutural alto (0,90)', 'texto com "aspas"', '{chaves}, vírgula'];

        $this->assertSame($motivos, $this->motivosFromPostgresArray($motivos));
    }

    public function test_empty_postgres_array_becomes_an_empty_list(): void
    {
        $this->assertSame([], $this->motivosFromPostgresArray([]));
    }

    /**
     * @param  list<string>  $motivos
     * @return list<string>
     */
    private function motivosFromPostgresArray(array $motivos): array
    {
        $row = DB::selectOne(
            'SELECT array_to_json(ARRAY(SELECT jsonb_array_elements_text(?::jsonb))) AS motivos_json',
            [json_encode($motivos)],
        );

        return (new PrioridadeSetor)->setRawAttributes((array) $row)->motivos;
    }
}
