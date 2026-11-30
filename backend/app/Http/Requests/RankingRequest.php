<?php

namespace App\Http\Requests;

use Illuminate\Database\ConnectionInterface;
use Illuminate\Foundation\Http\FormRequest;

class RankingRequest extends FormRequest
{
    public const DEFAULT_LIMITE = 10;

    /**
     * Aceita limite inteiro entre 1 e o número de setores carregados (pelo menos 1, se não houver setores).
     *
     * Exemplo: GET /api/v1/ranking?limite=5
     *
     * @return array<string, list<string>>
     */
    public function rules(ConnectionInterface $database): array
    {
        $maxLimite = max(1, $database->table('setores')->count());

        return ['limite' => ['sometimes', 'integer', "between:1,{$maxLimite}"]];
    }

    /**
     * Mensagens dos campos no formato do contrato: valor recebido e formato esperado.
     *
     * Exemplo: ['limite.between' => 'inválido: 0; esperado inteiro entre 1 e 269']
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'limite.integer' => 'inválido: :input; esperado número inteiro',
            'limite.between' => 'inválido: :input; esperado inteiro entre :min e :max',
        ];
    }

    /**
     * Devolve o limite validado ou o padrão do contrato (10).
     *
     * Exemplo: $request->limite() // 10
     */
    public function limite(): int
    {
        return $this->integer('limite', self::DEFAULT_LIMITE);
    }
}
