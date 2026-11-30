from datetime import date, datetime, timezone
from typing import Any, TypedDict

from http_client import HttpClient, QueryParams
from municipios import Municipio

API_URL = "https://info.dengue.mat.br/api/alertcity"
SEMANAS = 52
DOMINGO = 6
COLUNAS = ["geocode", "municipio", "se", "data_ini_se", "nivel", "casos", "casos_est", "rt"]


class Alerta(TypedDict):
    geocode: str
    municipio: str
    se: int
    data_ini_se: str
    nivel: int
    casos: int | None
    casos_est: float | None
    rt: float | None


def build_params(geocode: str, hoje: date) -> QueryParams:
    return {
        "geocode": geocode,
        "disease": "dengue",
        "format": "json",
        "ew_start": 1,
        "ew_end": 53,
        "ey_start": hoje.year - 1,
        "ey_end": hoje.year,
    }


def fetch_alertas(client: HttpClient, municipio: Municipio, hoje: date) -> list[Alerta]:
    registros = client.get_json(API_URL, build_params(municipio.geocode, hoje))
    if not isinstance(registros, list):
        raise ValueError(f"InfoDengue devolveu {registros!r:.200}; esperado uma lista de semanas")
    alertas = [to_alerta(r, municipio) for r in registros if r.get("nivel") is not None]
    return sorted(alertas, key=lambda alerta: alerta["se"])[-SEMANAS:]


def to_alerta(registro: dict[str, Any], municipio: Municipio) -> Alerta:
    return {
        "geocode": municipio.geocode,
        "municipio": municipio.nome,
        "se": int(registro["SE"]),
        "data_ini_se": garantir_domingo(epoch_ms_to_date(registro["data_iniSE"])).isoformat(),
        "nivel": int(registro["nivel"]),
        "casos": registro.get("casos"),
        "casos_est": registro.get("casos_est"),
        "rt": registro.get("Rt"),
    }


def epoch_ms_to_date(valor: object) -> date:
    if not isinstance(valor, int):
        raise ValueError(f"data_iniSE={valor!r}; esperado epoch em milissegundos (inteiro)")
    return datetime.fromtimestamp(valor / 1000, tz=timezone.utc).date()


def garantir_domingo(dia: date) -> date:
    if dia.weekday() != DOMINGO:
        raise ValueError(f"data_iniSE={dia.isoformat()} cai em {dia.strftime('%A')}; esperado um domingo")
    return dia
