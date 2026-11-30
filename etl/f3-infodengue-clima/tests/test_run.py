from datetime import date
from pathlib import Path

import clima
import infodengue
import run
from fakes import FakeHttpClient, semana_infodengue
from municipios import Municipio

BIRIGUI = Municipio(geocode="3506508", nome="Birigui", lat=-21.29, lon=-50.34)


def test_gerar_alertas_grava_csv_no_formato_do_contrato(tmp_path: Path) -> None:
    semana = semana_infodengue(202646, date(2026, 11, 15))
    semana["casos_est"] = None
    client = FakeHttpClient({infodengue.API_URL: [semana]})

    linhas = run.gerar_alertas(client, [BIRIGUI], date(2026, 11, 29), tmp_path)

    assert linhas == 1
    assert (tmp_path / "alertas.csv").read_text(encoding="utf-8") == (
        "geocode,municipio,se,data_ini_se,nivel,casos,casos_est,rt\n"
        "3506508,Birigui,202646,2026-11-15,2,10,,1.1\n"
    )


def test_gerar_clima_grava_csv_no_formato_do_contrato(tmp_path: Path) -> None:
    diario = {
        "time": ["2026-11-29"],
        "temperature_2m_max": [30.5],
        "temperature_2m_min": [22.1],
        "precipitation_sum": [4.1],
    }
    client = FakeHttpClient({clima.API_URL: {"daily": diario}})

    linhas = run.gerar_clima(client, [BIRIGUI], tmp_path)

    assert linhas == 1
    assert (tmp_path / "clima.csv").read_text(encoding="utf-8") == (
        "geocode,data,temp_min,temp_max,precip_mm\n"
        "3506508,2026-11-29,22.1,30.5,4.1\n"
    )


def test_gerar_alertas_consulta_cada_municipio_da_lista(tmp_path: Path) -> None:
    cidade_ficticia = Municipio(geocode="9999999", nome="Cidade Fictícia", lat=-21.0, lon=-50.0)
    client = FakeHttpClient({infodengue.API_URL: [semana_infodengue(202646, date(2026, 11, 15))]})

    run.gerar_alertas(client, [BIRIGUI, cidade_ficticia], date(2026, 11, 29), tmp_path)

    assert [params["geocode"] for _, params in client.chamadas] == ["3506508", "9999999"]
