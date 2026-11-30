import csv
import logging
import os
from pathlib import Path

import psycopg
from psycopg.conninfo import conninfo_to_dict

from json_log import configure_logging

logger = logging.getLogger("etl.f4")

SAIDA_DIR = Path(__file__).resolve().parent / "saida"
# Dados simulados só vão para o Postgres do Compose: o local (pela porta publicada ou pelo serviço) ou o de
# produção, que também se chama "postgres" na rede interna (make prod-dados-carregar). Um host remoto é engano.
HOSTS_DO_COMPOSE = frozenset({"localhost", "127.0.0.1", "::1", "postgres"})
Linha = dict[str, str | int | bool | None]

APAGAR_SIMULADOS = (
    "DELETE FROM denuncias WHERE origem = 'simulado'",
    "DELETE FROM visitas WHERE origem = 'simulado'",
)
INSERIR_VISITA = """
INSERT INTO visitas (cd_setor, ponto_estrategico_id, tipo_imovel, situacao, tem_foco, agente, geom, visitado_em, origem)
VALUES (%(cd_setor)s, %(ponto_estrategico_id)s, %(tipo_imovel)s, %(situacao)s, %(tem_foco)s, %(agente)s,
        ST_SetSRID(ST_MakePoint(%(lon)s::float8, %(lat)s::float8), 4326), %(visitado_em)s::timestamptz, %(origem)s)
RETURNING id
"""
INSERIR_FOCO = """
INSERT INTO focos (visita_id, tipo_deposito, quantidade, foto_path)
VALUES (%(visita_id)s, %(tipo_deposito)s, %(quantidade)s, %(foto_path)s)
"""
INSERIR_DENUNCIA = """
INSERT INTO denuncias (cd_setor, geom, descricao, foto_path, status, visita_id, origem, criado_em)
VALUES (%(cd_setor)s, ST_SetSRID(ST_MakePoint(%(lon)s::float8, %(lat)s::float8), 4326), %(descricao)s, %(foto_path)s,
        %(status)s, %(visita_id)s, %(origem)s, %(criado_em)s::timestamptz)
"""


def database_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise SystemExit("DATABASE_URL vazia; esperado algo como postgresql://usuario:senha@127.0.0.1:5433/denguard")
    host = conninfo_to_dict(url).get("host") or "localhost"
    if host not in HOSTS_DO_COMPOSE:
        hosts = ", ".join(sorted(HOSTS_DO_COMPOSE))
        raise SystemExit(f"host do banco: {host}; esperado o Postgres do Compose local ou de produção ({hosts})")
    return url


def ler_csv(caminho: Path) -> list[Linha]:
    with caminho.open(encoding="utf-8", newline="") as arquivo:
        return [{k: (v if v != "" else None) for k, v in linha.items()} for linha in csv.DictReader(arquivo)]


def ids_dos_pontos(cursor: psycopg.Cursor) -> dict[str, int]:
    cursor.execute("SELECT id_externo, id FROM pontos_estrategicos")
    return {str(id_externo).strip(): int(id_) for id_externo, id_ in cursor.fetchall()}


def preparar_visita(linha: Linha, pontos: dict[str, int]) -> Linha:
    pe = linha["pe_id_externo"]
    if pe is not None and pe not in pontos:
        raise ValueError(f"pe_id_externo={pe}; esperado um id_externo de pontos_estrategicos (rode o carregar da F2 antes)")
    return {**linha, "ponto_estrategico_id": pontos[pe] if pe is not None else None, "tem_foco": linha["tem_foco"] == "true"}


def inserir_visitas(cursor: psycopg.Cursor, linhas: list[Linha], pontos: dict[str, int]) -> dict[str, int]:
    cursor.executemany(INSERIR_VISITA, [preparar_visita(linha, pontos) for linha in linhas], returning=True)
    ids = []
    while True:
        ids.append(int(cursor.fetchone()[0]))
        if not cursor.nextset():
            break
    return {str(linha["id_externo"]): id_ for linha, id_ in zip(linhas, ids, strict=True)}


def inserir_focos(cursor: psycopg.Cursor, linhas: list[Linha], visitas: dict[str, int]) -> None:
    cursor.executemany(INSERIR_FOCO, [{**linha, "visita_id": visitas[str(linha["visita_id_externo"])]} for linha in linhas])


def carregar(conexao: psycopg.Connection, origem: Path) -> dict[str, int]:
    visitas, focos, denuncias = (ler_csv(origem / nome) for nome in ("visitas.csv", "focos.csv", "denuncias.csv"))
    with conexao.transaction(), conexao.cursor() as cursor:
        for comando in APAGAR_SIMULADOS:
            cursor.execute(comando)
        ids = inserir_visitas(cursor, visitas, ids_dos_pontos(cursor))
        inserir_focos(cursor, focos, ids)
        cursor.executemany(INSERIR_DENUNCIA, denuncias)
    return {"visitas": len(visitas), "focos": len(focos), "denuncias": len(denuncias)}


def main() -> None:
    configure_logging()
    with psycopg.connect(database_url()) as conexao:
        contagens = carregar(conexao, SAIDA_DIR)
    logger.info("carga da simulação concluída", extra={"context": contagens})


if __name__ == "__main__":
    main()
