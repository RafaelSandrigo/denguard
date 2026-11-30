<?php

namespace App\Services;

use App\Contracts\PhotoSanitizer;
use Illuminate\Container\Attributes\Config;
use Illuminate\Contracts\Filesystem\Factory as FilesystemFactory;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class FocoPhotoStore
{
    public function __construct(
        private readonly PhotoSanitizer $sanitizer,
        private readonly FilesystemFactory $filesystems,
        #[Config('denguard.fotos.disco')] private readonly string $diskName,
        #[Config('denguard.fotos.pasta')] private readonly string $folder,
    ) {}

    /**
     * Grava as fotos sem metadados e devolve o caminho de cada uma (null onde não houve foto).
     * Se uma falhar, apaga as já gravadas antes de repassar o erro.
     *
     * Exemplo: $store->storeAll([$foto, null]) // ['focos/0b6e...-4f2a.jpg', null]
     *
     * @param  list<UploadedFile|null>  $fotos
     * @return list<string|null>
     */
    public function storeAll(array $fotos): array
    {
        $paths = [];
        try {
            foreach ($fotos as $foto) {
                $paths[] = $foto === null ? null : $this->store($foto);
            }
        } catch (Throwable $exception) {
            $this->delete($paths);
            throw $exception;
        }

        return $paths;
    }

    /**
     * Apaga fotos gravadas por storeAll (ignora os null), por exemplo quando a visita não chega a ser salva.
     *
     * Exemplo: $store->delete(['focos/0b6e...-4f2a.jpg', null])
     *
     * @param  list<string|null>  $paths
     */
    public function delete(array $paths): void
    {
        $this->disk()->delete(array_values(array_filter($paths)));
    }

    private function store(UploadedFile $foto): string
    {
        $path = "{$this->folder}/".Str::uuid().'.'.$foto->extension();

        if (! $this->disk()->put($path, $this->sanitizer->sanitize($foto))) {
            throw new RuntimeException("Falha ao gravar a foto em {$this->diskName}:{$path}; esperado disco gravável.");
        }

        return $path;
    }

    private function disk(): Filesystem
    {
        return $this->filesystems->disk($this->diskName);
    }
}
