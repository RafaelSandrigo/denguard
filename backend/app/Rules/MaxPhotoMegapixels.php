<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;

class MaxPhotoMegapixels implements ValidationRule
{
    public function __construct(private readonly int $maxMegapixels) {}

    /**
     * Recusa imagem com mais pixels que o limite, lendo só o cabeçalho (getimagesize), sem decodificar.
     *
     * O GD decodifica a foto inteira na memória (4 bytes por pixel, mais uma cópia ao girar pela orientação
     * EXIF): um JPEG de 1 MB com 8000 × 8000 px passa no limite de tamanho e esgota o memory_limit do PHP.
     *
     * Exemplo: ['foto' => ['file', new MaxPhotoMegapixels(16)]]
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! $value instanceof UploadedFile) {
            return;
        }

        $size = @getimagesize($value->getRealPath());
        if ($size === false) {
            return;
        }

        $megapixels = $size[0] * $size[1] / 1_000_000;
        if ($megapixels <= $this->maxMegapixels) {
            return;
        }

        $fail(sprintf(
            'inválido: imagem com %s MP (%d × %d px); esperado até %d MP',
            number_format($megapixels, 1, ',', ''),
            $size[0],
            $size[1],
            $this->maxMegapixels,
        ));
    }
}
