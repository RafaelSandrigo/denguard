<?php

namespace App\Queries;

use Carbon\CarbonImmutable;
use Illuminate\Database\ConnectionInterface;

class DataReferenciaQuery
{
    public function __construct(private readonly ConnectionInterface $database) {}

    /**
     * Devolve a data de referência da view prioridade_setor: a última visita simulada ou, sem ela, o agora.
     *
     * Sem setores a view não tem linhas; também não há visitas (FK), então o agora é o mesmo que a view daria.
     *
     * Exemplo: $query->current()->toIso8601ZuluString() // "2026-11-29T18:00:00Z"
     */
    public function current(): CarbonImmutable
    {
        $dataReferencia = $this->database->scalar('SELECT data_referencia FROM prioridade_setor LIMIT 1');

        if ($dataReferencia === null) {
            return CarbonImmutable::now('UTC');
        }

        return CarbonImmutable::parse((string) $dataReferencia)->utc();
    }
}
