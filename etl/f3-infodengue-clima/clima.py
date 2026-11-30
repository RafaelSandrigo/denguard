from typing import Any, TypedDict

from http_client import HttpClient, QueryParams
from municipios import Municipio

API_URL = "https://api.open-meteo.com/v1/forecast"
DIAS = 14
VARIAVEIS = "temperature_2m_max,temperature_2m_min,precipitation_sum"
COLUNAS = ["geocode", "data", "temp_min", "temp_max", "precip_mm"]


class Previsao(TypedDict):
    geocode: str
    data: str
    temp_min: float | None
    temp_max: float | None
    precip_mm: float | None


def build_params(municipio: Municipio) -> QueryParams:
    return {
        "latitude": municipio.lat,
        "longitude": municipio.lon,
        "daily": VARIAVEIS,
        "timezone": "America/Sao_Paulo",
        "forecast_days": DIAS,
    }


def fetch_previsoes(client: HttpClient, municipio: Municipio) -> list[Previsao]:
    resposta = client.get_json(API_URL, build_params(municipio))
    diario = resposta.get("daily") if isinstance(resposta, dict) else None
    if not isinstance(diario, dict):
        raise ValueError(f"Open-Meteo devolveu {resposta!r:.200}; esperado um objeto com o bloco 'daily'")
    return to_previsoes(diario, municipio.geocode)


def to_previsoes(diario: dict[str, list[Any]], geocode: str) -> list[Previsao]:
    colunas = zip(
        diario["time"],
        diario["temperature_2m_min"],
        diario["temperature_2m_max"],
        diario["precipitation_sum"],
        strict=True,
    )
    return [
        {"geocode": geocode, "data": dia, "temp_min": minima, "temp_max": maxima, "precip_mm": chuva}
        for dia, minima, maxima, chuva in colunas
    ]
