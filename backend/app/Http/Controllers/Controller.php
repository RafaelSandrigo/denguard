<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

abstract class Controller
{
    /**
     * Responde em JSON mantendo decimais como decimais (0.0 em vez de 0), como no contrato da API.
     *
     * Exemplo: return $this->contractJson(['prioridade' => 1.0]); // {"prioridade":1.0}
     *
     * @param  array<string, mixed>  $body
     */
    protected function contractJson(array $body, int $status = 200): JsonResponse
    {
        return response()->json($body, $status, [], JSON_PRESERVE_ZERO_FRACTION);
    }
}
