<?php

namespace App\Services;

use Illuminate\Cache\RateLimiter;
use Illuminate\Container\Attributes\Config;
use Illuminate\Http\Exceptions\ThrottleRequestsException;

class SetorDenunciaCeiling
{
    private const WINDOW_SECONDS = 3600;

    public function __construct(
        private readonly RateLimiter $limiter,
        #[Config('denguard.denuncias.teto_por_setor_hora')] private readonly int $maxPerHour,
    ) {}

    /**
     * Falha com 429 (Retry-After até a janela abrir) se o setor já recebeu o teto de denúncias novas na hora.
     *
     * Exemplo: $ceiling->assertBelow('350650805000001') // lança ThrottleRequestsException no 11º envio
     */
    public function assertBelow(string $cdSetor): void
    {
        $key = $this->key($cdSetor);
        if (! $this->limiter->tooManyAttempts($key, $this->maxPerHour)) {
            return;
        }

        throw new ThrottleRequestsException(
            "teto de {$this->maxPerHour} denúncias por hora atingido no setor {$cdSetor}; esperado envio após a janela de 1 hora",
            null,
            ['Retry-After' => $this->limiter->availableIn($key)],
        );
    }

    /**
     * Conta uma denúncia nova no setor; chamado só quando a denúncia foi de fato gravada.
     *
     * Exemplo: $ceiling->record('350650805000001')
     */
    public function record(string $cdSetor): void
    {
        $this->limiter->hit($this->key($cdSetor), self::WINDOW_SECONDS);
    }

    private function key(string $cdSetor): string
    {
        return "denuncias-setor:{$cdSetor}";
    }
}
