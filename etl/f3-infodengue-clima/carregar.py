import csv
import logging
import os
from dataclasses import dataclass
from pathlib import Path

import psycopg

import clima
import infodengue
from csv_saida import SAIDA_DIR
from json_log import configure_logging

logger = logging.getLogger("etl.f3")

CsvRow = dict[str, str | None]


@dataclass(frozen=True)
class Carga:
    tabela: str
    arquivo: str
    colunas: list[str]
    chave: list[str]


CARGAS = [
    Carga("alertas_cidade", "alertas.csv", infodengue.COLUNAS, ["geocode", "se"]),
    Carga("clima_previsao", "clima.csv", clima.COLUNAS, ["geocode", "data"]),
]


def build_upsert_sql(carga: Carga) -> str:
    colunas = ", ".join(carga.colunas)
    valores = ", ".join(f"%({c})s" for c in carga.colunas)
    atualizacoes = ", ".join(f"{c} = EXCLUDED.{c}" for c in carga.colunas if c not in carga.chave)
    return (
        f"INSERT INTO {carga.tabela} ({colunas}) VALUES ({valores}) "
        f"ON CONFLICT ({', '.join(carga.chave)}) DO UPDATE SET {atualizacoes}"
    )


def read_csv(path: Path) -> list[CsvRow]:
    with path.open(encoding="utf-8", newline="") as file:
        return [{k: v if v != "" else None for k, v in row.items()} for row in csv.DictReader(file)]


def database_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise SystemExit("DATABASE_URL vazia; esperado algo como postgresql://usuario:senha@localhost:5433/banco")
    return url


def carregar(conexao: psycopg.Connection, carga: Carga, origem: Path) -> int:
    linhas = read_csv(origem / carga.arquivo)
    with conexao.cursor() as cursor:
        cursor.executemany(build_upsert_sql(carga), linhas)
    logger.info("carga concluída", extra={"context": {"tabela": carga.tabela, "linhas": len(linhas)}})
    return len(linhas)


def main() -> None:
    configure_logging()
    with psycopg.connect(database_url()) as conexao:
        for carga in CARGAS:
            carregar(conexao, carga, SAIDA_DIR)


if __name__ == "__main__":
    main()
