<?php

namespace App\Http\Requests;

use App\Queries\SetorAtPointQuery;
use Illuminate\Container\Attributes\Config;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use LogicException;

class VisitaStoreRequest extends FormRequest
{
    private const TIPOS_IMOVEL = ['residencia', 'comercio', 'terreno_baldio', 'ponto_estrategico', 'outro'];

    private const SITUACOES = ['trabalhado', 'fechado', 'recusado'];

    private const TIPOS_DEPOSITO = ['A1', 'A2', 'B', 'C', 'D1', 'D2', 'E'];

    private const VERDADEIROS = ['true', '1'];

    private const MAX_AGENTE = 100;

    private const MAX_QUANTIDADE = 999;

    private ?string $cdSetor = null;

    /**
     * Regras do POST /visitas (contrato e coerência entre campos); a foto é validada pelo conteúdo, não pelo nome.
     *
     * Exemplo: POST /api/v1/visitas com lat, lon, tipo_imovel, situacao, tem_foco, agente e focos[0][tipo_deposito]
     *
     * @param  array{max_kb: int, max_px: int}  $fotos
     * @return array<string, list<mixed>>
     */
    public function rules(#[Config('denguard.visitas.max_focos')] int $maxFocos, #[Config('denguard.fotos')] array $fotos): array
    {
        return [
            'lat' => ['bail', 'required', 'numeric', 'between:-90,90'],
            'lon' => ['bail', 'required', 'numeric', 'between:-180,180'],
            'tipo_imovel' => ['required', Rule::in(self::TIPOS_IMOVEL)],
            'situacao' => ['required', Rule::in(self::SITUACOES)],
            'tem_foco' => ['bail', 'required', Rule::in([...self::VERDADEIROS, 'false', '0']), 'declined_if:situacao,fechado,recusado'],
            'agente' => ['required', 'string', 'max:'.self::MAX_AGENTE],
            'ponto_estrategico_id' => [
                'bail', 'required_if:tipo_imovel,ponto_estrategico', 'prohibited_unless:tipo_imovel,ponto_estrategico', 'integer',
                Rule::exists('pontos_estrategicos', 'id')->where(fn ($query) => $query->whereRaw('ativo AND NOT mei')),
            ],
            'focos' => ['bail', 'required_if:tem_foco,true,1', 'prohibited_unless:tem_foco,true,1', 'list', "max:{$maxFocos}"],
            'focos.*.tipo_deposito' => ['required', Rule::in(self::TIPOS_DEPOSITO)],
            'focos.*.quantidade' => ['nullable', 'integer', 'between:1,'.self::MAX_QUANTIDADE],
            'focos.*.foto' => [
                'bail', 'file', 'mimes:jpg,jpeg,png,webp', "max:{$fotos['max_kb']}",
                "dimensions:max_width={$fotos['max_px']},max_height={$fotos['max_px']}",
            ],
            'denuncia_id' => ['bail', 'integer', Rule::exists('denuncias', 'id')->where('status', 'pendente')],
        ];
    }

    /**
     * Mensagens no formato do contrato: valor recebido e formato esperado.
     *
     * Exemplo: ['situacao.in' => 'inválido: aberto; esperado trabalhado, fechado ou recusado']
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        $maxMb = intdiv((int) config('denguard.fotos.max_kb'), 1024);
        $maxPx = (int) config('denguard.fotos.max_px');
        $foto = "esperado jpeg, png ou webp de até {$maxMb} MB";
        $lat = 'inválido: :input; esperado número entre -90 e 90';
        $lon = 'inválido: :input; esperado número entre -180 e 180';
        $quantidade = 'inválido: :input; esperado inteiro entre 1 e '.self::MAX_QUANTIDADE;

        return [
            'required' => 'obrigatório',
            'lat.numeric' => $lat,
            'lat.between' => $lat,
            'lon.numeric' => $lon,
            'lon.between' => $lon,
            'tipo_imovel.in' => 'inválido: :input; esperado residencia, comercio, terreno_baldio, ponto_estrategico ou outro',
            'situacao.in' => 'inválido: :input; esperado trabalhado, fechado ou recusado',
            'tem_foco.in' => 'inválido: :input; esperado true ou false',
            'tem_foco.declined_if' => 'inválido: :input; esperado false quando situacao é :value',
            'agente.string' => 'inválido: :input; esperado texto',
            'agente.max' => 'inválido: texto com mais de :max caracteres; esperado até :max',
            'ponto_estrategico_id.required_if' => 'obrigatório quando tipo_imovel é ponto_estrategico',
            'ponto_estrategico_id.prohibited_unless' => 'inválido: :input; esperado só quando tipo_imovel é ponto_estrategico',
            'ponto_estrategico_id.integer' => 'inválido: :input; esperado número inteiro',
            'ponto_estrategico_id.exists' => 'inválido: :input; esperado id de ponto estratégico ativo e sem MEI',
            'focos.required_if' => 'obrigatório quando tem_foco é true',
            'focos.prohibited_unless' => 'inválido: focos enviados; esperado nenhum foco quando tem_foco é false',
            'focos.list' => 'inválido: focos fora de ordem; esperado lista focos[0], focos[1]...',
            'focos.max' => 'inválido: mais de :max focos; esperado até :max',
            'focos.*.tipo_deposito.in' => 'inválido: :input; esperado A1, A2, B, C, D1, D2 ou E',
            'focos.*.quantidade.integer' => $quantidade,
            'focos.*.quantidade.between' => $quantidade,
            'focos.*.foto.uploaded' => "inválido: o envio do arquivo falhou; {$foto}",
            'focos.*.foto.file' => "inválido: não é arquivo; {$foto}",
            'focos.*.foto.mimes' => "inválido: arquivo não é jpeg, png ou webp; {$foto}",
            'focos.*.foto.max' => "inválido: arquivo maior que {$maxMb} MB; {$foto}",
            'focos.*.foto.dimensions' => "inválido: imagem com mais de {$maxPx} px de lado; esperado até {$maxPx} px",
            'denuncia_id.integer' => 'inválido: :input; esperado número inteiro',
            'denuncia_id.exists' => 'inválido: :input; esperado id de denúncia pendente',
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
        return [function (Validator $validator) use ($setores): void {
            if ($validator->errors()->hasAny(['lat', 'lon'])) {
                return;
            }

            $this->cdSetor = $setores->find($this->float('lat'), $this->float('lon'));
            if ($this->cdSetor !== null) {
                return;
            }

            $mensagem = "fora dos setores carregados: lat {$this->input('lat')}, lon {$this->input('lon')}; esperado ponto dentro de um setor";
            $validator->errors()->add('lat', $mensagem)->add('lon', $mensagem);
        }];
    }

    /**
     * Setor que contém a visita, calculado na validação.
     *
     * Exemplo: $request->cdSetor() // "350650805000001"
     */
    public function cdSetor(): string
    {
        return $this->cdSetor ?? throw new LogicException('cdSetor() chamado antes da validação; esperado request validado.');
    }

    /**
     * Colunas da visita vindas do cliente, já validadas; visitado_em, origem e geom ficam com quem grava.
     *
     * Exemplo: $request->visitaAttributes() // ['cd_setor' => '3506...', 'tem_foco' => true, ...]
     *
     * @return array{cd_setor: string, ponto_estrategico_id: int|null, tipo_imovel: string, situacao: string, tem_foco: bool, agente: string}
     */
    public function visitaAttributes(): array
    {
        return [
            'cd_setor' => $this->cdSetor(),
            'ponto_estrategico_id' => $this->has('ponto_estrategico_id') ? $this->integer('ponto_estrategico_id') : null,
            'tipo_imovel' => $this->string('tipo_imovel')->value(),
            'situacao' => $this->string('situacao')->value(),
            'tem_foco' => in_array($this->input('tem_foco'), self::VERDADEIROS, true),
            'agente' => $this->string('agente')->value(),
        ];
    }

    /**
     * Focos validados, com quantidade padrão 1 e a foto, quando enviada.
     *
     * Exemplo: $request->focos() // [['tipo_deposito' => 'B', 'quantidade' => 1, 'foto' => null]]
     *
     * @return list<array{tipo_deposito: string, quantidade: int, foto: UploadedFile|null}>
     */
    public function focos(): array
    {
        return array_map(fn (array $foco): array => [
            'tipo_deposito' => $foco['tipo_deposito'],
            'quantidade' => (int) ($foco['quantidade'] ?? 1),
            'foto' => $foco['foto'] ?? null,
        ], $this->validated('focos', []));
    }

    /**
     * Denúncia pendente que esta visita atende, se informada.
     *
     * Exemplo: $request->denunciaId() // 7
     */
    public function denunciaId(): ?int
    {
        return $this->has('denuncia_id') ? $this->integer('denuncia_id') : null;
    }
}
