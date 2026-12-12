<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\LocatesInSetor;
use App\Http\Requests\Concerns\ValidatesPhoto;
use App\Queries\SetorAtPointQuery;
use Illuminate\Container\Attributes\Config;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Validator;

class DenunciaStoreRequest extends FormRequest
{
    use LocatesInSetor;
    use ValidatesPhoto;

    // Nome plausível para bot preencher; fica escondido do morador na SPA. Não é campo de negócio.
    private const HONEYPOT_FIELD = 'site';

    /**
     * Regras do POST /denuncias: ponto dentro de um setor, descrição obrigatória e foto opcional.
     * Só esses campos são lidos; status, origem e criado_em ficam com o servidor.
     *
     * Exemplo: POST /api/v1/denuncias com lat, lon, descricao e, opcionalmente, foto
     *
     * @return array<string, list<string>>
     */
    public function rules(#[Config('denguard.denuncias.max_descricao')] int $maxDescricao): array
    {
        return [
            ...$this->locationRules(),
            // Texto só com espaços chega nulo (TrimStrings e ConvertEmptyStringsToNull) e cai no required.
            // O regex com /u falha em UTF-8 inválido (ex.: Latin-1), que a máscara de contato não consegue tratar.
            'descricao' => ['bail', 'required', 'string', 'regex:/^.*$/su', "max:{$maxDescricao}"],
            'foto' => $this->photoRules(),
        ];
    }

    /**
     * Mensagens no formato do contrato: valor recebido e formato esperado.
     *
     * Exemplo: ['descricao.max' => 'inválido: texto com mais de 500 caracteres; esperado até 500']
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'required' => 'obrigatório',
            ...$this->locationMessages(),
            ...$this->photoMessages('foto'),
            'descricao.string' => 'inválido: :input; esperado texto',
            'descricao.regex' => 'inválido: texto com codificação inválida; esperado UTF-8',
            'descricao.max' => 'inválido: texto com mais de :max caracteres; esperado até :max',
        ];
    }

    /**
     * Depois das regras, exige que o ponto caia num setor carregado (ST_Contains) e guarda o cd_setor.
     *
     * Exemplo: lat -21.4, lon -50.5 -> 422 com "fora dos setores carregados" em lat e lon
     *
     * @return list<callable(Validator): void>
     */
    public function after(SetorAtPointQuery $setores): array
    {
        return [$this->ensureInsideSetor($setores)];
    }

    /**
     * Descrição validada, ainda sem a máscara de contato (aplicada por quem grava).
     *
     * Exemplo: $request->descricao() // "Pneu com água parada no terreno"
     */
    public function descricao(): string
    {
        return $this->string('descricao')->value();
    }

    /**
     * Se o campo-armadilha veio preenchido (só um bot preenche): a denúncia deve ser descartada em silêncio.
     *
     * Exemplo: $request->honeypotFilled() // true quando site=http://spam.example
     */
    public function honeypotFilled(): bool
    {
        return $this->filled(self::HONEYPOT_FIELD);
    }

    /**
     * Foto enviada, se houver.
     *
     * Exemplo: $request->foto() // UploadedFile ou null
     */
    public function foto(): ?UploadedFile
    {
        $foto = $this->file('foto');

        return $foto instanceof UploadedFile ? $foto : null;
    }
}
