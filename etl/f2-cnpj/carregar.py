import csv, os, sys
from pathlib import Path
import psycopg

ARQ = Path(__file__).resolve().parent / "saida" / "pontos_estrategicos.csv"
URL = os.environ.get("DATABASE_URL")
if not URL:
    sys.exit("Defina a variavel DATABASE_URL")

with open(ARQ, encoding="utf-8", newline="") as f:
    linhas = [{**l, "cnpj": l["cnpj"] or None, "cnae": l["cnae"] or None, "endereco": l["endereco"] or None,
               "ativo": l["ativo"] == "true"} for l in csv.DictReader(f)]
com_cnpj = [l for l in linhas if l["cnpj"]]
manuais = [l for l in linhas if not l["cnpj"]]

INSERIR = """
INSERT INTO pontos_estrategicos (cnpj, nome, cnae, categoria, origem, endereco, geom, precisao_geo, ativo)
VALUES (%(cnpj)s, %(nome)s, %(cnae)s, %(categoria)s, %(origem)s, %(endereco)s,
        ST_SetSRID(ST_MakePoint(%(lon)s::float8, %(lat)s::float8), 4326), %(precisao_geo)s, %(ativo)s)
ON CONFLICT (cnpj) DO UPDATE SET
    nome = EXCLUDED.nome, cnae = EXCLUDED.cnae, categoria = EXCLUDED.categoria, origem = EXCLUDED.origem,
    endereco = EXCLUDED.endereco, geom = EXCLUDED.geom, precisao_geo = EXCLUDED.precisao_geo,
    ativo = EXCLUDED.ativo
"""

ATUALIZAR_MANUAL = """
UPDATE pontos_estrategicos SET
    cnae = %(cnae)s, categoria = %(categoria)s, endereco = %(endereco)s,
    geom = ST_SetSRID(ST_MakePoint(%(lon)s::float8, %(lat)s::float8), 4326),
    precisao_geo = %(precisao_geo)s, ativo = %(ativo)s
WHERE origem = 'manual' AND nome = %(nome)s
"""

with psycopg.connect(URL) as conn, conn.cursor() as cur:
    cur.executemany(INSERIR, com_cnpj)
    for m in manuais:
        cur.execute(ATUALIZAR_MANUAL, m)
        if cur.rowcount == 0:
            cur.execute(INSERIR, m)
    cur.execute("UPDATE pontos_estrategicos SET ativo = false WHERE origem = 'cnpj' AND NOT (cnpj = ANY(%s))",
                ([l["cnpj"] for l in com_cnpj],))

    cur.execute("SELECT count(*) FROM setores")
    if cur.fetchone()[0]:
        cur.execute("""
            UPDATE pontos_estrategicos p
            SET cd_setor = (SELECT s.cd_setor FROM setores s WHERE ST_Contains(s.geom, p.geom) LIMIT 1)
        """)
    else:
        print("setores vazia: cd_setor fica nulo ate a F1 carregar os setores")

    cur.execute("SELECT count(*), count(*) FILTER (WHERE ativo), count(cd_setor) FROM pontos_estrategicos")
    total, ativos, com_setor = cur.fetchone()
    cur.execute("SELECT categoria, count(*) FROM pontos_estrategicos WHERE ativo GROUP BY 1 ORDER BY 2 DESC")
    categorias = cur.fetchall()

print(f"total: {total}  ativos: {ativos}  com setor: {com_setor}  sem setor: {total - com_setor}")
for cat, n in categorias:
    print(f"{n:4d}  {cat}")