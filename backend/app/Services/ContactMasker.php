<?php

namespace App\Services;

use InvalidArgumentException;

/**
 * Mascara telefones e e-mails em texto livre do cidadão, para a API não guardar nem devolver contato pessoal.
 *
 * As regex são simples de propósito: não pegam nome próprio nem telefone por extenso (docs/melhorias.md).
 */
class ContactMasker
{
    private const EMAIL = '/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/u';

    // Telefone brasileiro: +55 e DDD opcionais, 8 ou 9 dígitos com separador opcional no meio; os lookarounds
    // impedem pegar um trecho de número maior.
    private const TELEFONE = '/(?<!\d)(?:\+?55[\s.-]?)?(?:\(?\d{2}\)?[\s.-]?)?9?\d{4}[\s.-]?\d{4}(?!\d)/u';

    /**
     * Troca e-mails por "[e-mail removido]" e telefones por "[telefone removido]".
     *
     * Exemplo: $masker->mask('ligue (18) 99876-5432') // 'ligue [telefone removido]'
     */
    public function mask(string $texto): string
    {
        return $this->replace(self::TELEFONE, '[telefone removido]', $this->replace(self::EMAIL, '[e-mail removido]', $texto));
    }

    // Com UTF-8 inválido o preg_replace devolve null; convertido para string, apagaria o texto inteiro sem erro.
    private function replace(string $pattern, string $replacement, string $texto): string
    {
        $resultado = preg_replace($pattern, $replacement, $texto);

        if ($resultado === null) {
            throw new InvalidArgumentException('texto com codificação inválida ('.preg_last_error_msg().'); esperado UTF-8');
        }

        return $resultado;
    }
}
