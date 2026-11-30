<?php

namespace App\Http\Requests;

use Illuminate\Database\ConnectionInterface;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class PlanoSemanaRequest extends FormRequest
{
    /**
     * Aceita equipes e setores_por_equipe inteiros, cada um entre 1 e o máximo do config/denguard.php (10).
     *
     * Exemplo: GET /api/v1/plano-semana?equipes=4&setores_por_equipe=4
     *
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        $maxEquipes = (int) config('denguard.plano_semana.max_equipes');
        $maxSetores = (int) config('denguard.plano_semana.max_setores_por_equipe');

        return [
            'equipes' => ['sometimes', 'bail', 'integer', "between:1,{$maxEquipes}"],
            'setores_por_equipe' => ['sometimes', 'bail', 'integer', "between:1,{$maxSetores}"],
        ];
    }

    /**
     * Mensagens dos campos no formato do contrato: valor recebido e formato esperado.
     *
     * Exemplo: ['equipes.between' => 'inválido: 0; esperado inteiro entre 1 e 10']
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'equipes.integer' => 'inválido: :input; esperado número inteiro',
            'equipes.between' => 'inválido: :input; esperado inteiro entre :min e :max',
            'setores_por_equipe.integer' => 'inválido: :input; esperado número inteiro',
            'setores_por_equipe.between' => 'inválido: :input; esperado inteiro entre :min e :max',
        ];
    }

    /**
     * Depois das regras, exige que equipes × setores_por_equipe caiba no número de setores carregados.
     *
     * Exemplo: 3 equipes × 2 setores com 5 setores carregados -> 422 em equipes e em setores_por_equipe
     *
     * @return list<callable(Validator): void>
     */
    public function after(ConnectionInterface $database): array
    {
        return [function (Validator $validator) use ($database): void {
            if ($validator->errors()->hasAny(['equipes', 'setores_por_equipe'])) {
                return;
            }

            $carregados = $database->table('setores')->count();
            $pedidos = $this->equipes() * $this->setoresPorEquipe();
            if ($pedidos <= $carregados) {
                return;
            }

            $mensagem = "inválido: equipes {$this->equipes()} × setores_por_equipe {$this->setoresPorEquipe()} = {$pedidos}; "
                ."esperado no máximo {$carregados} (setores carregados)";
            $validator->errors()->add('equipes', $mensagem)->add('setores_por_equipe', $mensagem);
        }];
    }

    /**
     * Número de equipes pedido ou o padrão do config/denguard.php (4).
     *
     * Exemplo: $request->equipes() // 4
     */
    public function equipes(): int
    {
        return $this->integer('equipes', (int) config('denguard.plano_semana.equipes'));
    }

    /**
     * Setores por equipe pedidos ou o padrão do config/denguard.php (4).
     *
     * Exemplo: $request->setoresPorEquipe() // 4
     */
    public function setoresPorEquipe(): int
    {
        return $this->integer('setores_por_equipe', (int) config('denguard.plano_semana.setores_por_equipe'));
    }
}
