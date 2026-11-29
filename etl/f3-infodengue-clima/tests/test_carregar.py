from pathlib import Path

import pytest

import carregar


def test_build_upsert_sql_atualiza_tudo_menos_a_chave() -> None:
    carga = carregar.Carga("clima_previsao", "clima.csv", ["geocode", "data", "temp_min"], ["geocode", "data"])

    sql = carregar.build_upsert_sql(carga)

    assert sql == (
        "INSERT INTO clima_previsao (geocode, data, temp_min) "
        "VALUES (%(geocode)s, %(data)s, %(temp_min)s) "
        "ON CONFLICT (geocode, data) DO UPDATE SET temp_min = EXCLUDED.temp_min"
    )


def test_cargas_usam_a_chave_primaria_das_tabelas() -> None:
    chaves = {carga.tabela: carga.chave for carga in carregar.CARGAS}

    assert chaves == {"alertas_cidade": ["geocode", "se"], "clima_previsao": ["geocode", "data"]}


def test_read_csv_converte_campo_vazio_em_none(tmp_path: Path) -> None:
    arquivo = tmp_path / "alertas.csv"
    arquivo.write_text("geocode,casos_est\n3506508,\n", encoding="utf-8")

    assert carregar.read_csv(arquivo) == [{"geocode": "3506508", "casos_est": None}]


def test_database_url_explica_o_formato_quando_falta(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)

    with pytest.raises(SystemExit, match="postgresql://"):
        carregar.database_url()
