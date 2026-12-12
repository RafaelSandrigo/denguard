<?php

namespace App\Actions;

use App\Http\Requests\DenunciaStoreRequest;
use Illuminate\Support\Facades\Log;

class AbsorbBotDenuncia
{
    /**
     * Responde como se a denúncia tivesse sido aceita, sem gravar nada, para o bot que preencheu o honeypot não
     * perceber a armadilha. O log guarda só o fato e o IP, nunca o conteúdo do campo.
     *
     * Exemplo: $absorb->handle($request)->duplicada // false
     */
    public function handle(DenunciaStoreRequest $request): RegisterDenunciaResult
    {
        Log::warning('denuncia.honeypot', ['ip' => $request->ip()]);

        // Id aleatório e plausível: usar o próximo id real revelaria o volume de denúncias e custaria uma consulta.
        return new RegisterDenunciaResult(random_int(1_000, 999_999), $request->cdSetor(), false);
    }
}
