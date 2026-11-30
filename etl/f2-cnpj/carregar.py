import csv
import os
import sys
from pathlib import Path

import psycopg

ARQ = Path(__file__).resolve().parent / "saida" / "pontos_estrategicos.csv"

UPSERT = """
INSERT INTO pontos_estrategicos
    (id_externo, nome, cnae, categoria, origem, endereco, geom, precisao_geo, cd_setor, mei, ativo)
VALUES (%(id_externo)s, %(nome)s, %(cnae)s, %(categoria)s, %(origem)s, %(endereco)s,
        ST_SetSRID(ST_MakePoint(%(lon)s::float8, %(lat)s::float8), 4326),
        %(precisao_geo)s, %(cd_setor)s, %(mei)s, %(ativo)s)
ON CONFLICT (id_externo) DO UPDATE SET
    nome = EXCLUDED.nome, cnae = EXCLUDED.cnae, categoria = EXCLUDED.categoria, origem = EXCLUDED.origem,
    endereco = EXCLUDED.endereco, geom = EXCLUDED.geom, precisao_geo = EXCLUDED.precisao_geo,
    cd_setor = EXCLUDED.cd_setor, mei = EXCLUDED.mei, ativo = EXCLUDED.ativo
"""

RESUMO = """
SELECT count(*), count(*) FILTER (WHERE ativo), count(*) FILTER (WHERE mei), count(geom) FILTER (WHERE ativo), count(cd_setor)
FROM pontos_estrategicos
"""


def preparar(linha):
    return {
        **linha,
        "cnae": linha["cnae"] or None,
        "endereco": linha["endereco"] or None,
        "lat": linha["lat"] or None,
        "lon": linha["lon"] or None,
        "cd_setor": linha["cd_setor"] or None,
        "mei": linha["mei"] == "true",
        "ativo": linha["ativo"] == "true",
    }


def ler_csv(caminho):
    with open(caminho, encoding="utf-8", newline="") as f:
        return [preparar(l) for l in csv.DictReader(f)]


def carregar(conn, linhas):
    with conn.cursor() as cur:
        cur.executemany(UPSERT, linhas)
        cur.execute("UPDATE pontos_estrategicos SET ativo = false WHERE NOT (id_externo = ANY(%s))",
                    ([l["id_externo"] for l in linhas],))
        cur.execute(RESUMO)
        return cur.fetchone()


def main():
    url = os.environ.get("DATABASE_URL")
    if not url:
        sys.exit("Defina a variavel DATABASE_URL")
    linhas = ler_csv(ARQ)
    with psycopg.connect(url) as conn:
        total, ativos, mei, com_ponto, com_setor = carregar(conn, linhas)
    print(f"total: {total}  ativos: {ativos}  mei: {mei}  no mapa: {com_ponto}  com setor: {com_setor}")


if __name__ == "__main__":
    main()
