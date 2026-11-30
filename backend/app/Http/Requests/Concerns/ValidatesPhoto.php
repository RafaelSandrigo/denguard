<?php

namespace App\Http\Requests\Concerns;

use App\Rules\MaxPhotoMegapixels;

/**
 * Regras e mensagens da foto enviada pelo celular (foco, denúncia): validada pelo conteúdo, não pela extensão.
 */
trait ValidatesPhoto
{
    /**
     * @return list<string|MaxPhotoMegapixels>
     */
    protected function photoRules(): array
    {
        $maxKb = (int) config('denguard.fotos.max_kb');
        $maxPx = (int) config('denguard.fotos.max_px');
        $maxMegapixels = (int) config('denguard.fotos.max_megapixels');

        return [
            'bail', 'file', 'mimes:jpg,jpeg,png,webp', "max:{$maxKb}", "dimensions:max_width={$maxPx},max_height={$maxPx}",
            new MaxPhotoMegapixels($maxMegapixels),
        ];
    }

    /**
     * @return array<string, string>
     */
    protected function photoMessages(string $field): array
    {
        $maxMb = intdiv((int) config('denguard.fotos.max_kb'), 1024);
        $maxPx = (int) config('denguard.fotos.max_px');
        $foto = "esperado jpeg, png ou webp de até {$maxMb} MB";

        return [
            "{$field}.uploaded" => "inválido: o envio do arquivo falhou; {$foto}",
            "{$field}.file" => "inválido: não é arquivo; {$foto}",
            "{$field}.mimes" => "inválido: arquivo não é jpeg, png ou webp; {$foto}",
            "{$field}.max" => "inválido: arquivo maior que {$maxMb} MB; {$foto}",
            "{$field}.dimensions" => "inválido: imagem com mais de {$maxPx} px de lado; esperado até {$maxPx} px",
        ];
    }
}
