import pytest

import clima
from fakes import FakeHttpClient
from municipios import Municipio

BIRIGUI = Municipio(geocode="3506508", nome="Birigui", lat=-21.29, lon=-50.34)

DIARIO_REAL = {
    "time": ["2026-11-29", "2026-11-30"],
    "temperature_2m_max": [30.5, 30.0],
    "temperature_2m_min": [22.1, 22.8],
    "precipitation_sum": [4.1, 10.5],
}


def test_build_params_pede_14_dias_no_fuso_de_sao_paulo() -> None:
    params = clima.build_params(BIRIGUI)

    assert (params["latitude"], params["longitude"]) == (-21.29, -50.34)
    assert params["forecast_days"] == 14
    assert params["timezone"] == "America/Sao_Paulo"
    assert params["daily"] == "temperature_2m_max,temperature_2m_min,precipitation_sum"


def test_fetch_previsoes_transforma_colunas_em_uma_linha_por_dia() -> None:
    client = FakeHttpClient({clima.API_URL: {"daily": DIARIO_REAL}})

    previsoes = clima.fetch_previsoes(client, BIRIGUI)

    assert previsoes == [
        {"geocode": "3506508", "data": "2026-11-29", "temp_min": 22.1, "temp_max": 30.5, "precip_mm": 4.1},
        {"geocode": "3506508", "data": "2026-11-30", "temp_min": 22.8, "temp_max": 30.0, "precip_mm": 10.5},
    ]


def test_fetch_previsoes_rejeita_resposta_sem_daily() -> None:
    client = FakeHttpClient({clima.API_URL: {"error": True, "reason": "latitude inválida"}})

    with pytest.raises(ValueError, match="esperado um objeto com o bloco 'daily'"):
        clima.fetch_previsoes(client, BIRIGUI)


def test_to_previsoes_falha_se_alguma_variavel_vier_com_menos_dias() -> None:
    incompleto = {**DIARIO_REAL, "precipitation_sum": [4.1]}

    with pytest.raises(ValueError):
        clima.to_previsoes(incompleto, "3506508")
