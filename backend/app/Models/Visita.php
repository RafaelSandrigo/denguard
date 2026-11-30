<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Visita extends Model
{
    protected $table = 'visitas';

    public $timestamps = false;

    protected $fillable = [
        'cd_setor', 'ponto_estrategico_id', 'tipo_imovel', 'situacao', 'tem_foco', 'agente', 'geom', 'visitado_em', 'origem',
    ];

    /**
     * Tipos das colunas da visita.
     *
     * Exemplo: Visita::query()->first()->tem_foco // true
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'ponto_estrategico_id' => 'integer',
            'tem_foco' => 'boolean',
            'visitado_em' => 'immutable_datetime',
        ];
    }

    /**
     * Focos (depósitos com larva) encontrados na visita.
     *
     * Exemplo: $visita->focos()->createMany([['tipo_deposito' => 'B', 'quantidade' => 1]])
     *
     * @return HasMany<Foco, $this>
     */
    public function focos(): HasMany
    {
        return $this->hasMany(Foco::class);
    }

    /**
     * Linha da view prioridade_setor do setor da visita (ranking e prioridade já com esta visita).
     *
     * Exemplo: $visita->prioridadeSetor->ranking // 2
     *
     * @return BelongsTo<PrioridadeSetor, $this>
     */
    public function prioridadeSetor(): BelongsTo
    {
        return $this->belongsTo(PrioridadeSetor::class, 'cd_setor', 'cd_setor');
    }
}
