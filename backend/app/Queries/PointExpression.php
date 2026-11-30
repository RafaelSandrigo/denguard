<?php

namespace App\Queries;

use Illuminate\Database\Query\Expression;

final class PointExpression
{
    /**
     * Ponto PostGIS (SRID 4326) para gravar numa coluna geometry(Point); o PostGIS recebe lon antes de lat.
     *
     * Exemplo: Visita::query()->create(['geom' => PointExpression::fromLatLon(-21.295, -50.345), ...])
     */
    public static function fromLatLon(float $lat, float $lon): Expression
    {
        return new Expression(sprintf('ST_SetSRID(ST_MakePoint(%.8F, %.8F), 4326)', $lon, $lat));
    }
}
