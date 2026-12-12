<?php

namespace App\Actions;

use App\Models\Denuncia;

/**
 * Resultado do POST /denuncias: a denúncia gravada ou a pendente próxima que já cobria o aviso.
 */
final readonly class RegisterDenunciaResult
{
    public function __construct(
        public int $id,
        public string $cdSetor,
        public bool $duplicada,
    ) {}

    /**
     * Denúncia nova, recém-gravada.
     *
     * Exemplo: RegisterDenunciaResult::created($denuncia)->duplicada // false
     */
    public static function created(Denuncia $denuncia): self
    {
        return new self($denuncia->id, $denuncia->cd_setor, false);
    }

    /**
     * Denúncia pendente já existente perto do ponto; nada foi gravado.
     *
     * Exemplo: RegisterDenunciaResult::duplicateOf($existente)->duplicada // true
     */
    public static function duplicateOf(Denuncia $existing): self
    {
        return new self($existing->id, $existing->cd_setor, true);
    }
}
