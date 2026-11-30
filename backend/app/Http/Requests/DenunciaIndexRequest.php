<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class DenunciaIndexRequest extends FormRequest
{
    /**
     * Aceita status=pendente ou status=vistoriada; sem o parâmetro, vêm todas as denúncias.
     *
     * Exemplo: GET /api/v1/denuncias?status=pendente
     *
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return ['status' => ['sometimes', 'in:pendente,vistoriada']];
    }

    /**
     * Mensagem do campo no formato do contrato: valor recebido e formato esperado.
     *
     * Exemplo: ['status.in' => 'inválido: aberta; esperado pendente ou vistoriada']
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['status.in' => 'inválido: :input; esperado pendente ou vistoriada'];
    }

    /**
     * Devolve o status pedido ou null (todas).
     *
     * Exemplo: $request->status() // "pendente"
     */
    public function status(): ?string
    {
        return $this->has('status') ? $this->string('status')->value() : null;
    }
}
