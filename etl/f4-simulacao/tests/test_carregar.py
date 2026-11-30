import pytest

import carregar


def test_apaga_somente_linhas_simuladas() -> None:
    assert all(comando.endswith("WHERE origem = 'simulado'") for comando in carregar.APAGAR_SIMULADOS)
    assert [c.split()[2] for c in carregar.APAGAR_SIMULADOS] == ["denuncias", "visitas"]


@pytest.mark.parametrize("url", ["postgresql://u:s@127.0.0.1:5433/denguard", "postgresql://u:s@postgres:5432/denguard"])
def test_database_url_aceita_o_postgres_do_compose(monkeypatch: pytest.MonkeyPatch, url: str) -> None:
    monkeypatch.setenv("DATABASE_URL", url)

    assert carregar.database_url() == url


def test_database_url_recusa_host_remoto(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql://u:s@db.exemplo.com.br:5432/denguard")

    with pytest.raises(SystemExit, match="Compose local ou de produção"):
        carregar.database_url()


def test_database_url_explica_o_formato_quando_falta(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)

    with pytest.raises(SystemExit, match="postgresql://"):
        carregar.database_url()


def test_preparar_visita_recusa_ponto_desconhecido() -> None:
    linha = {"pe_id_externo": "x" * 64, "tem_foco": "false"}

    with pytest.raises(ValueError, match="esperado um id_externo"):
        carregar.preparar_visita(linha, {})


def test_preparar_visita_resolve_o_ponto_pelo_id_externo() -> None:
    linha = {"pe_id_externo": "a" * 64, "tem_foco": "true"}

    preparada = carregar.preparar_visita(linha, {"a" * 64: 7})

    assert (preparada["ponto_estrategico_id"], preparada["tem_foco"]) == (7, True)
