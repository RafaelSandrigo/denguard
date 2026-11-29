import logging
from datetime import date
from pathlib import Path

import clima
import infodengue
from csv_saida import SAIDA_DIR, write_csv
from http_client import HttpClient, UrllibHttpClient
from json_log import configure_logging
from municipios import MUNICIPIOS, Municipio

logger = logging.getLogger("etl.f3")


def gerar_alertas(client: HttpClient, municipios: list[Municipio], hoje: date, destino: Path) -> int:
    alertas = [a for m in municipios for a in infodengue.fetch_alertas(client, m, hoje)]
    write_csv(destino / "alertas.csv", infodengue.COLUNAS, alertas)
    logger.info("alertas gerados", extra={"context": {"linhas": len(alertas), "arquivo": "alertas.csv"}})
    return len(alertas)


def gerar_clima(client: HttpClient, municipios: list[Municipio], destino: Path) -> int:
    previsoes = [p for m in municipios for p in clima.fetch_previsoes(client, m)]
    write_csv(destino / "clima.csv", clima.COLUNAS, previsoes)
    logger.info("clima gerado", extra={"context": {"linhas": len(previsoes), "arquivo": "clima.csv"}})
    return len(previsoes)


def main() -> None:
    configure_logging()
    client = UrllibHttpClient()
    gerar_alertas(client, MUNICIPIOS, date.today(), SAIDA_DIR)
    gerar_clima(client, MUNICIPIOS, SAIDA_DIR)


if __name__ == "__main__":
    main()
