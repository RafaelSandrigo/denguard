<?php

namespace App\Http\Controllers;

use Illuminate\Database\ConnectionInterface;
use Illuminate\Http\JsonResponse;

// Usado pelo frontend e por monitoramento para confirmar que a API alcança o banco e o PostGIS.
class HealthController extends Controller
{
    public function __construct(private readonly ConnectionInterface $database) {}

    /**
     * Informa o estado da API, o banco conectado e a versão do PostGIS (null se ausente).
     *
     * Exemplo: GET /api/v1/health -> {"status":"ok","database":"denguard","postgis":"3.5.7"}
     */
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'database' => $this->database->getDatabaseName(),
            'postgis' => $this->postgisVersion(),
        ]);
    }

    private function postgisVersion(): ?string
    {
        $version = $this->database->scalar('SELECT extversion FROM pg_extension WHERE extname = ?', ['postgis']);

        return $version === null ? null : (string) $version;
    }
}
