from datetime import date

import pytest

import infodengue
from fakes import FakeHttpClient, semana_infodengue, semanas_consecutivas
from municipios import Municipio

BIRIGUI = Municipio(geocode="3506508", nome="Birigui", lat=-21.29, lon=-50.34)
PRIMEIRO_DOMINGO_2025 = date(2025, 1, 5)

REGISTRO_REAL_202646 = {
    "SE": 202646,
    "data_iniSE": 1794700800000,
    "nivel": 1,
    "casos": 29,
    "casos_est": 76.0,
    "Rt": 1.387206,
}


def client_com(semanas: list[dict]) -> FakeHttpClient:
    return FakeHttpClient({infodengue.API_URL: semanas})


def test_to_alerta_mapeia_registro_real_da_api() -> None:
    alerta = infodengue.to_alerta(REGISTRO_REAL_202646, BIRIGUI)

    assert alerta == {
        "geocode": "3506508",
        "municipio": "Birigui",
        "se": 202646,
        "data_ini_se": "2026-11-15",
        "nivel": 1,
        "casos": 29,
        "casos_est": 76.0,
        "rt": 1.387206,
    }


def test_epoch_ms_to_date_usa_utc_para_nao_voltar_para_sabado() -> None:
    assert infodengue.epoch_ms_to_date(1794700800000) == date(2026, 11, 15)


def test_epoch_ms_to_date_rejeita_texto() -> None:
    with pytest.raises(ValueError, match="esperado epoch em milissegundos"):
        infodengue.epoch_ms_to_date("2026-11-15")


def test_garantir_domingo_rejeita_outro_dia() -> None:
    with pytest.raises(ValueError, match="esperado um domingo"):
        infodengue.garantir_domingo(date(2026, 11, 16))


def test_build_params_cobre_o_ano_anterior_na_virada_do_ano() -> None:
    params = infodengue.build_params("3506508", date(2026, 1, 5))

    assert (params["ey_start"], params["ew_start"]) == (2025, 1)
    assert (params["ey_end"], params["ew_end"]) == (2026, 53)
    assert params["disease"] == "dengue"


def test_fetch_alertas_mantem_so_as_52_semanas_mais_recentes() -> None:
    semanas = semanas_consecutivas(60, PRIMEIRO_DOMINGO_2025)

    alertas = infodengue.fetch_alertas(client_com(semanas), BIRIGUI, date(2026, 3, 1))

    assert len(alertas) == 52
    assert alertas[0]["se"] == 202509
    assert alertas[-1]["se"] == 202560


def test_fetch_alertas_ordena_por_semana() -> None:
    semanas = list(reversed(semanas_consecutivas(3, PRIMEIRO_DOMINGO_2025)))

    alertas = infodengue.fetch_alertas(client_com(semanas), BIRIGUI, date(2025, 2, 1))

    assert [a["se"] for a in alertas] == [202501, 202502, 202503]


def test_fetch_alertas_descarta_semana_sem_nivel() -> None:
    semanas = semanas_consecutivas(2, PRIMEIRO_DOMINGO_2025)
    semanas.append(semana_infodengue(202503, date(2025, 1, 19), nivel=None))

    alertas = infodengue.fetch_alertas(client_com(semanas), BIRIGUI, date(2025, 2, 1))

    assert [a["se"] for a in alertas] == [202501, 202502]


def test_fetch_alertas_mantem_semana_com_casos_est_nulo() -> None:
    semana = semana_infodengue(202501, PRIMEIRO_DOMINGO_2025)
    semana["casos_est"] = None

    alertas = infodengue.fetch_alertas(client_com([semana]), BIRIGUI, date(2025, 2, 1))

    assert alertas[0]["casos_est"] is None


def test_fetch_alertas_rejeita_resposta_que_nao_e_lista() -> None:
    client = FakeHttpClient({infodengue.API_URL: {"erro": "geocode inválido"}})

    with pytest.raises(ValueError, match="esperado uma lista de semanas"):
        infodengue.fetch_alertas(client, BIRIGUI, date(2026, 11, 29))
