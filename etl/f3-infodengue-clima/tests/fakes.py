from datetime import date, datetime, timedelta, timezone
from typing import Any

from http_client import QueryParams


class FakeHttpClient:
    def __init__(self, respostas: dict[str, Any]) -> None:
        self.respostas = respostas
        self.chamadas: list[tuple[str, QueryParams]] = []

    def get_json(self, url: str, params: QueryParams) -> Any:
        self.chamadas.append((url, params))
        return self.respostas[url]


def epoch_ms(dia: date) -> int:
    return int(datetime(dia.year, dia.month, dia.day, tzinfo=timezone.utc).timestamp() * 1000)


def semana_infodengue(se: int, inicio: date, nivel: int | None = 2) -> dict[str, Any]:
    return {
        "SE": se,
        "data_iniSE": epoch_ms(inicio),
        "nivel": nivel,
        "casos": 10,
        "casos_est": 12.5,
        "Rt": 1.1,
        "municipio_nome": "Birigui",
    }


def semanas_consecutivas(quantidade: int, primeiro_domingo: date) -> list[dict[str, Any]]:
    return [
        semana_infodengue(202500 + i + 1, primeiro_domingo + timedelta(weeks=i))
        for i in range(quantidade)
    ]
