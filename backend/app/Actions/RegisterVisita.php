<?php

namespace App\Actions;

use App\Http\Requests\VisitaStoreRequest;
use App\Models\Denuncia;
use App\Models\Visita;
use App\Services\FocoPhotoStore;
use Carbon\CarbonImmutable;
use Illuminate\Database\ConnectionInterface;
use Illuminate\Database\Query\Expression;
use Throwable;

class RegisterVisita
{
    public function __construct(private readonly ConnectionInterface $database, private readonly FocoPhotoStore $photos) {}

    /**
     * Grava a visita de campo (hora do servidor), os focos com as fotos e, se houver, atende a denúncia.
     * Tudo numa transação; se o banco falhar, as fotos gravadas são apagadas.
     *
     * Exemplo: $registerVisita->handle($request)->prioridadeSetor->ranking // 2
     */
    public function handle(VisitaStoreRequest $request): Visita
    {
        $focos = $request->focos();
        $fotoPaths = $this->photos->storeAll(array_column($focos, 'foto'));

        try {
            $visita = $this->database->transaction(fn (): Visita => $this->insert($request, $focos, $fotoPaths));
        } catch (Throwable $exception) {
            $this->photos->delete($fotoPaths);
            throw $exception;
        }

        return $visita->load('prioridadeSetor');
    }

    private function insert(VisitaStoreRequest $request, array $focos, array $fotoPaths): Visita
    {
        $visita = Visita::query()->create([
            ...$request->visitaAttributes(),
            'geom' => $this->point($request->float('lat'), $request->float('lon')),
            'visitado_em' => CarbonImmutable::now(),
            'origem' => 'campo',
        ]);

        $visita->focos()->createMany(array_map(fn (array $foco, ?string $fotoPath): array => [
            'tipo_deposito' => $foco['tipo_deposito'],
            'quantidade' => $foco['quantidade'],
            'foto_path' => $fotoPath,
        ], $focos, $fotoPaths));

        $this->attendDenuncia($request->denunciaId(), $visita);

        return $visita;
    }

    private function attendDenuncia(?int $denunciaId, Visita $visita): void
    {
        if ($denunciaId === null) {
            return;
        }

        Denuncia::query()->pendente()->whereKey($denunciaId)->update(['status' => 'vistoriada', 'visita_id' => $visita->id]);
    }

    private function point(float $lat, float $lon): Expression
    {
        return new Expression(sprintf('ST_SetSRID(ST_MakePoint(%.8F, %.8F), 4326)', $lon, $lat));
    }
}
