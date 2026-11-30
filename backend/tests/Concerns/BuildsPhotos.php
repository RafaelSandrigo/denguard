<?php

namespace Tests\Concerns;

trait BuildsPhotos
{
    /**
     * JPEG com um bloco EXIF (orientação e um marcador GPS-SECRETO), para conferir que o servidor descarta o EXIF.
     */
    protected function jpegWithExif(int $width, int $height, int $orientation = 1): string
    {
        ob_start();
        imagejpeg(imagecreatetruecolor($width, $height));
        $jpeg = (string) ob_get_clean();

        $tiff = 'II'.pack('vV', 42, 8).pack('v', 1).pack('vvV', 0x0112, 3, 1).pack('vv', $orientation, 0).pack('V', 0);
        $payload = "Exif\0\0".$tiff.'GPS-SECRETO';
        $app1 = "\xFF\xE1".pack('n', strlen($payload) + 2).$payload;

        return substr($jpeg, 0, 2).$app1.substr($jpeg, 2);
    }
}
