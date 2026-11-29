<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    // Trava: os testes usam RefreshDatabase e apagam as tabelas. Nunca rodam fora de um banco *_test.
    protected function setUp(): void
    {
        parent::setUp();

        $database = (string) config('database.connections.'.config('database.default').'.database');

        if (! str_ends_with($database, '_test')) {
            throw new RuntimeException("Os testes só rodam num banco *_test; configurado: \"{$database}\".");
        }
    }
}
