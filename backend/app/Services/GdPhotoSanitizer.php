<?php

namespace App\Services;

use App\Contracts\PhotoSanitizer;
use ErrorException;
use GdImage;
use Illuminate\Container\Attributes\Config;
use Illuminate\Http\UploadedFile;
use InvalidArgumentException;

class GdPhotoSanitizer implements PhotoSanitizer
{
    public function __construct(#[Config('denguard.fotos.qualidade')] private readonly int $quality) {}

    /**
     * Recodifica a foto com GD: a imagem nova não carrega nenhum metadado do arquivo original.
     *
     * Exemplo: $sanitizer->sanitize($request->file('focos.0.foto')) // bytes de um JPEG sem EXIF
     */
    public function sanitize(UploadedFile $foto): string
    {
        $image = imagecreatefromstring((string) file_get_contents($foto->getRealPath()));
        if ($image === false) {
            throw new InvalidArgumentException("Foto ilegível: {$foto->getClientOriginalName()}; esperado jpeg, png ou webp válido.");
        }

        return $this->encode($this->upright($image, $this->orientation($foto)), (string) $foto->getMimeType());
    }

    private function orientation(UploadedFile $foto): int
    {
        if ($foto->getMimeType() !== 'image/jpeg') {
            return 1;
        }

        try {
            $exif = exif_read_data($foto->getRealPath());
        } catch (ErrorException) {
            return 1;
        }

        return is_array($exif) ? (int) ($exif['Orientation'] ?? 1) : 1;
    }

    private function upright(GdImage $image, int $orientation): GdImage
    {
        $angle = match ($orientation) {
            3 => 180,
            6 => 270,
            8 => 90,
            default => 0,
        };

        return $angle === 0 ? $image : imagerotate($image, $angle, 0);
    }

    private function encode(GdImage $image, string $mimeType): string
    {
        $write = match ($mimeType) {
            'image/png' => fn (): bool => imagepng($image),
            'image/webp' => fn (): bool => imagewebp($image, null, $this->quality),
            'image/jpeg' => fn (): bool => imagejpeg($image, null, $this->quality),
            default => throw new InvalidArgumentException("Formato de foto não suportado: {$mimeType}; esperado image/jpeg, image/png ou image/webp."),
        };

        imagesavealpha($image, true);
        ob_start();
        $write();

        return (string) ob_get_clean();
    }
}
