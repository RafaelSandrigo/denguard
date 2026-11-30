<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class ContractErrorRenderer
{
    /**
     * Converte uma falha de validação no erro 422 do contrato: {erro, mensagem, campos}.
     *
     * Exemplo: $renderer->validation($exception) -> {"erro":"validacao","mensagem":"Dados inválidos: limite.","campos":{...}}
     */
    public function validation(ValidationException $exception): JsonResponse
    {
        $campos = $exception->errors();

        return response()->json([
            'erro' => 'validacao',
            'mensagem' => 'Dados inválidos: '.implode(', ', array_keys($campos)).'.',
            'campos' => $campos,
        ], 422);
    }

    /**
     * Responde 404 no formato do contrato, sem campos: {erro: "nao_encontrado", mensagem}.
     *
     * Exemplo: $renderer->notFound('Nenhum alerta carregado para o município 3506508.')
     */
    public function notFound(string $mensagem): JsonResponse
    {
        return response()->json(['erro' => 'nao_encontrado', 'mensagem' => $mensagem], 404);
    }
}
