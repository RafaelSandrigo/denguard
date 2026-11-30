<?php

namespace App\Http\Resources;

use App\Models\PrioridadeSetor;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property PrioridadeSetor $resource
 */
class SetorPropertiesResource extends JsonResource
{
    /** @var list<string> */
    public const PROPERTIES = [
        'cd_setor', 'rotulo', 'bairro', 'domicilios', 'risco_estrutural',
        'imoveis_trabalhados_30d', 'imoveis_com_foco_30d', 'cobertura_30d', 'indice_foco_30d', 'foco_estimado',
        'pe_total', 'pe_vencidos', 'denuncias_pendentes',
        'c_risco', 'c_sem_cobertura', 'c_foco', 'c_pe', 'prioridade', 'ponto_cego', 'ranking', 'motivos',
    ];

    /**
     * Formata as colunas da view prioridade_setor como as properties do contrato (sem data_referencia).
     *
     * Exemplo: (new SetorPropertiesResource($prioridadeSetor))->resolve() // ['cd_setor' => '3506...', ...]
     *
     * @return array<string, string|int|float|bool|list<string>|null>
     */
    public function toArray(Request $request): array
    {
        return $this->resource->only(self::PROPERTIES);
    }
}
