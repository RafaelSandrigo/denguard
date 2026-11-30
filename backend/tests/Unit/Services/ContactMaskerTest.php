<?php

namespace Tests\Unit\Services;

use App\Services\ContactMasker;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class ContactMaskerTest extends TestCase
{
    #[DataProvider('textos')]
    public function test_masks_phones_and_emails(string $texto, string $esperado): void
    {
        $this->assertSame($esperado, (new ContactMasker)->mask($texto));
    }

    public function test_rejects_text_that_is_not_utf8_instead_of_erasing_it(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('texto com codificação inválida (Malformed UTF-8 characters, possibly incorrectly encoded); esperado UTF-8');

        (new ContactMasker)->mask("Caixa d'\xE1gua");
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function textos(): array
    {
        return [
            'celular com DDD entre parênteses' => ['ligue (18) 99876-5432', 'ligue [telefone removido]'],
            'celular sem separadores' => ['zap 18998765432 ok', 'zap [telefone removido] ok'],
            'fixo com espaço' => ['tel 3642 1234', 'tel [telefone removido]'],
            'com código do país' => ['+55 18 99876-5432', '[telefone removido]'],
            'e-mail' => ['fale com maria.souza+dengue@gmail.com.br.', 'fale com [e-mail removido].'],
            'número de casa fica' => ['Rua Tamoio, 123, perto do 45', 'Rua Tamoio, 123, perto do 45'],
            'texto sem contato fica' => ['Pneus com água parada há dias', 'Pneus com água parada há dias'],
        ];
    }
}
