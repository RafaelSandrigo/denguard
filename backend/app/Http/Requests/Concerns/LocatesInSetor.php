<?php

namespace App\Http\Requests\Concerns;

use App\Queries\SetorAtPointQuery;
use Illuminate\Validation\Validator;
use LogicException;

/**
 * Validação de lat/lon de um registro de campo (visita, denúncia) e do setor que contém o ponto (ST_Contains).
 */
trait LocatesInSetor
{
    private ?string $cdSetor = null;

    /**
     * Setor que contém o ponto, calculado na validação.
     *
     * Exemplo: $request->cdSetor() // "350650805000001"
     */
    public function cdSetor(): string
    {
        return $this->cdSetor ?? throw new LogicException('cdSetor() chamado antes da validação; esperado request validado.');
    }

    /**
     * @return array{lat: list<string>, lon: list<string>}
     */
    protected function locationRules(): array
    {
        return [
            'lat' => ['bail', 'required', 'numeric', 'between:-90,90'],
            'lon' => ['bail', 'required', 'numeric', 'between:-180,180'],
        ];
    }

    /**
     * @return array<string, string>
     */
    protected function locationMessages(): array
    {
        $lat = 'inválido: :input; esperado número entre -90 e 90';
        $lon = 'inválido: :input; esperado número entre -180 e 180';

        return ['lat.numeric' => $lat, 'lat.between' => $lat, 'lon.numeric' => $lon, 'lon.between' => $lon];
    }

    /**
     * Depois das regras, exige que o ponto caia num setor carregado e guarda o cd_setor; senão, 422 em lat e lon.
     *
     * @return callable(Validator): void
     */
    protected function ensureInsideSetor(SetorAtPointQuery $setores): callable
    {
        return function (Validator $validator) use ($setores): void {
            if ($validator->errors()->hasAny(['lat', 'lon'])) {
                return;
            }

            $this->cdSetor = $setores->find($this->float('lat'), $this->float('lon'));
            if ($this->cdSetor !== null) {
                return;
            }

            $mensagem = "fora dos setores carregados: lat {$this->input('lat')}, lon {$this->input('lon')}; esperado ponto dentro de um setor";
            $validator->errors()->add('lat', $mensagem)->add('lon', $mensagem);
        };
    }
}
