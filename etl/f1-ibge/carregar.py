import json
import os
import sys
from pathlib import Path

import psycopg

GEOJSON = Path("etl/f1-ibge/saida/setores_birigui.geojson")

COLUNAS = [
    "cd_setor", "rotulo", "bairro", "domicilios", "populacao", "area_km2",
    "pct_agua_inadequada", "pct_lixo_sem_coleta", "densidade_hab_km2", "risco_estrutural",
]

SQL_UPSERT = f"""
INSERT INTO setores ({", ".join(COLUNAS)}, geom)
VALUES ({", ".join(["%s"] * len(COLUNAS))}, ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)))
ON CONFLICT (cd_setor) DO UPDATE SET
{", ".join(f"{c} = EXCLUDED.{c}" for c in COLUNAS[1:])},
geom = EXCLUDED.geom
"""


def linhas_do_geojson(caminho):
    dados = json.loads(Path(caminho).read_text(encoding="utf-8"))
    for f in dados["features"]:
        p = f["properties"]
        yield tuple(p[c] for c in COLUNAS) + (json.dumps(f["geometry"]),)


def carregar(caminho=GEOJSON, url=None):
    url = url or os.environ.get("DATABASE_URL")
    if not url:
        raise SystemExit("defina DATABASE_URL")
    linhas = list(linhas_do_geojson(caminho))
    if not linhas:
        raise SystemExit(f"{caminho} sem features")
    with psycopg.connect(url) as conn:
        with conn.transaction():
            with conn.cursor() as cur:
                cur.executemany(SQL_UPSERT, linhas)
    return len(linhas)


if __name__ == "__main__":
    n = carregar(sys.argv[1] if len(sys.argv) > 1 else GEOJSON)
    print(f"upsert de {n} setores concluído")
