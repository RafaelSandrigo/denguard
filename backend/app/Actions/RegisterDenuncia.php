<?php

namespace App\Actions;

use App\Http\Requests\DenunciaStoreRequest;
use App\Models\Denuncia;
use App\Queries\NearbyPendingDenunciaQuery;
use App\Queries\PointExpression;
use App\Services\ContactMasker;
use App\Services\PhotoStore;
use App\Services\SetorDenunciaCeiling;
use Carbon\CarbonImmutable;
use Illuminate\Container\Attributes\Config;
use Illuminate\Database\ConnectionInterface;
use Throwable;

class RegisterDenuncia
{
    public function __construct(
        private readonly PhotoStore $photos,
        private readonly ContactMasker $masker,
        private readonly ConnectionInterface $database,
        private readonly NearbyPendingDenunciaQuery $nearby,
        private readonly SetorDenunciaCeiling $ceiling,
        #[Config('denguard.fotos.pastas.denuncias')] private readonly string $fotoFolder,
    ) {}

    /**
     * Grava a denúncia do cidadão como pendente, com a hora do servidor, telefone e e-mail mascarados na descrição
     * e a foto sem EXIF. Se já há denúncia pendente perto do ponto, não grava (nem guarda a foto) e devolve a
     * existente; se o setor estourou o teto por hora, lança ThrottleRequestsException (429).
     *
     * Exemplo: $registerDenuncia->handle($request)->id // 49
     */
    public function handle(DenunciaStoreRequest $request): RegisterDenunciaResult
    {
        return $this->database->transaction(function () use ($request): RegisterDenunciaResult {
            // Serializa os envios do mesmo setor: sem isso, dois envios simultâneos do mesmo ponto passariam juntos
            // pela checagem de duplicata e pelo teto. O lock solta no fim da transação. Duas denúncias coladas
            // numa divisa de setores podem escapar da duplicata; é uma corrida rara e sem dano (vira duas pendentes).
            $this->database->select('SELECT pg_advisory_xact_lock(hashtext(?))', [$request->cdSetor()]);

            $existing = $this->nearby->find($request->float('lat'), $request->float('lon'));
            if ($existing !== null) {
                return RegisterDenunciaResult::duplicateOf($existing);
            }

            $this->ceiling->assertBelow($request->cdSetor());
            $denuncia = $this->store($request);
            $this->ceiling->record($request->cdSetor());

            return RegisterDenunciaResult::created($denuncia);
        });
    }

    private function store(DenunciaStoreRequest $request): Denuncia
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
