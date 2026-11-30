<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Denuncia extends Model
{
    protected $table = 'denuncias';

    public $timestamps = false;

    /**
     * Restringe às denúncias ainda não atendidas por uma visita.
     *
     * Exemplo: Denuncia::query()->pendente()->whereKey(7)->update([...])
     */
    #[Scope]
    protected function pendente(Builder $query): void
    {
        $query->where('status', 'pendente');
    }
}
