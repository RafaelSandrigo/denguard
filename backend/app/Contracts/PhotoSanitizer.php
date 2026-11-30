<?php

namespace App\Contracts;

use Illuminate\Http\UploadedFile;

interface PhotoSanitizer
{
    /**
     * Recodifica a foto sem metadados (EXIF, GPS), já na orientação correta, no mesmo formato.
     *
     * Exemplo: $sanitizer->sanitize($foto) // bytes de um JPEG sem EXIF
     */
    public function sanitize(UploadedFile $foto): string;
}
