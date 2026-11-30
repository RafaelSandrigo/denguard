<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PontoEstrategicoIndexRequest extends FormRequest
{
    /**
     * Aceita vencidos=true ou vencidos=false; sem o parâmetro, vêm todos os pontos.
     *
     * Exemplo: GET /api/v1/pontos-estrategicos?vencidos=true
     *
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return ['vencidos' => ['sometimes', 'in:true,false']];
    }

    /**
     * Mensagem do campo no formato do contrato: valor recebido e formato esperado.
     *
     * Exemplo: ['vencidos.in' => 'inválido: sim; esperado true ou false']
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['vencidos.in' => 'inválido: :input; esperado true ou false'];
    }

    /**
     * Devolve o filtro pedido: true (só vencidos), false (só em dia) ou null (todos).
     *
     * Exemplo: $request->vencidos() // true
     */
    public function vencidos(): ?bool
    {
        if (! $this->has('vencidos')) {
            return null;
        }

        return $this->query('vencidos') === 'true';
    }
}
