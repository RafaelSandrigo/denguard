<?php

namespace Tests\Feature;

use Carbon\CarbonInterface;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AlertaAtualViewTest extends TestCase
{
    use RefreshDatabase;

    private const BIRIGUI = '3506508';

    private const PRIMEIRA_SE = 202640;

    public function test_returns_only_the_most_recent_week(): void
    {
        $this->insertSemanas(self::BIRIGUI, ['1.1000', '1.2000', '1.3000']);

        $alerta = DB::table('alerta_atual')->where('geocode', self::BIRIGUI)->sole();

        $this->assertSame(self::PRIMEIRA_SE + 2, $alerta->se);
        $this->assertSame('1.3000', $alerta->rt);
    }

    public function test_returns_one_row_per_municipio(): void
    {
        $this->insertSemanas(self::BIRIGUI, ['1.1000', '1.2000']);
        $this->insertSemanas('9999999', ['0.9000']);

        $geocodes = DB::table('alerta_atual')->orderBy('geocode')->pluck('geocode')->all();

        $this->assertSame([self::BIRIGUI, '9999999'], $geocodes);
    }

    /**
     * @param  list<string|null>  $rts  rt de cada semana, da mais antiga para a mais recente
     */
    #[DataProvider('tendencias')]
    public function test_tendencia_follows_rt_of_the_last_two_weeks(array $rts, string $tendencia): void
    {
        $this->insertSemanas(self::BIRIGUI, $rts);

        $alerta = DB::table('alerta_atual')->where('geocode', self::BIRIGUI)->sole();

        $this->assertSame($tendencia, $alerta->tendencia);
    }

    /**
     * @return array<string, array{list<string|null>, string}>
     */
    public static function tendencias(): array
    {
        return [
            'rt acima de 1 nas 2 últimas' => [['1.2000', '1.4000'], 'subindo'],
            'rt abaixo de 1 nas 2 últimas' => [['0.9000', '0.8000'], 'caindo'],
            'rt cruzou 1' => [['0.9000', '1.3000'], 'estavel'],
            'rt exatamente 1' => [['1.0000', '1.0000'], 'estavel'],
            'uma semana só' => [['1.5000'], 'estavel'],
            'rt nulo na semana anterior' => [[null, '1.5000'], 'estavel'],
            'semana mais antiga não conta' => [['0.5000', '1.2000', '1.3000'], 'subindo'],
        ];
    }

    public function test_down_drops_the_view(): void
    {
        $migration = require database_path('migrations/2026_11_30_000009_create_alerta_atual_view.php');

        $migration->down();

        $this->assertSame([], DB::select("SELECT 1 FROM pg_views WHERE viewname = 'alerta_atual'"));
    }

    /**
     * @param  list<string|null>  $rts
     */
    private function insertSemanas(string $geocode, array $rts): void
    {
        foreach ($rts as $offset => $rt) {
            DB::table('alertas_cidade')->insert([
                'geocode' => $geocode,
                'municipio' => 'Municipio '.$geocode,
                'se' => self::PRIMEIRA_SE + $offset,
                'data_ini_se' => now()->startOfWeek(CarbonInterface::SUNDAY)->subWeeks(count($rts) - $offset)->toDateString(),
                'nivel' => 2,
                'casos' => 10,
                'casos_est' => '12.50',
                'rt' => $rt,
            ]);
        }
    }
}
