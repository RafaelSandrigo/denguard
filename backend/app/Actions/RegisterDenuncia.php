<?php

namespace App\Actions;

use App\Http\Requests\DenunciaStoreRequest;
use App\Models\Denuncia;
use App\Queries\PointExpression;
use App\Services\ContactMasker;
use App\Services\PhotoStore;
use Carbon\CarbonImmutable;
use Illuminate\Container\Attributes\Config;
use Throwable;

class RegisterDenuncia
{
    public function __construct(
        private readonly PhotoStore $photos,
        private readonly ContactMasker $masker,
        #[Config('denguard.fotos.pastas.denuncias')] private readonly string $fotoFolder,
    ) {}

    /**
     * Grava a denúncia do cidadão como pendente, com a hora do servidor, telefone e e-mail mascarados na descrição
     * e a foto sem EXIF; se o banco falhar, a foto gravada é apagada.
     *
     * Exemplo: $registerDenuncia->handle($request)->id // 49
     */
    public function handle(DenunciaStoreRequest $request): Denuncia
    {
        $fotoPaths = $this->photos->storeAll([$request->foto()], $this->fotoFolder);

        try {
            return Denuncia::query()->create([
                'cd_setor' => $request->cdSetor(),
                'geom' => PointExpression::fromLatLon($request->float('lat'), $request->float('lon')),
                'descricao' => $this->masker->mask($request->descricao()),
                'foto_path' => $fotoPaths[0],
                'status' => 'pendente',
                'origem' => 'cidadao',
                'criado_em' => CarbonImmutable::now(),
            ]);
        } catch (Throwable $exception) {
            $this->photos->delete($fotoPaths);
            throw $exception;
        }
    }
}
