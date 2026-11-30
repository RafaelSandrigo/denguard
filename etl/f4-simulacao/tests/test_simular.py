from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from shapely import contains_xy

import simular
from cenarios import NAO_VISITADOS, SEM_VISITA, SEM_VISITA_RISCO_ALTO
from datas import BRASILIA
from entrada import ler_pontos, ler_setores

ANCORA = datetime(2026, 11, 30, 3, 0, tzinfo=timezone.utc)
REFERENCIA = datetime(2026, 11, 27, 19, 59, 59, tzinfo=timezone.utc)


@pytest.fixture(scope="module")
def setores():
    return ler_setores()


@pytest.fixture(scope="module")
def resultado(setores):
    return simular.simular(setores, ler_pontos(), simular.SEED_PADRAO, ANCORA)


def instante(texto: str) -> datetime:
    return datetime.strptime(texto, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def gerar_arquivos(destino: Path, seed: int) -> dict[str, bytes]:
    simular.main(["--seed", str(seed), "--ate", ANCORA.isoformat(), "--saida", str(destino)])
    return {p.name: p.read_bytes() for p in sorted(destino.glob("*.csv"))}


def test_mesma_seed_e_ancora_geram_arquivos_identicos(tmp_path: Path) -> None:
    primeiro = gerar_arquivos(tmp_path / "a", 2026)
    segundo = gerar_arquivos(tmp_path / "b", 2026)

    assert set(primeiro) == {"visitas.csv", "focos.csv", "denuncias.csv"}
    assert primeiro == segundo


def test_cenarios_so_sao_gravados_quando_pedidos(tmp_path: Path) -> None:
    destino = tmp_path / "fora" / "cenarios.csv"
    simular.main(["--ate", ANCORA.isoformat(), "--saida", str(tmp_path / "saida"), "--cenarios", str(destino)])

    assert destino.read_text(encoding="utf-8").startswith("cd_setor,cenario\n")
    assert not (tmp_path / "saida" / "cenarios.csv").exists()


def test_seed_diferente_gera_outra_simulacao(tmp_path: Path) -> None:
    assert gerar_arquivos(tmp_path / "a", 2026)["visitas.csv"] != gerar_arquivos(tmp_path / "b", 7)["visitas.csv"]


def test_visitas_em_dia_util_no_expediente_dos_ultimos_45_dias(resultado) -> None:
    for linha in resultado.visitas:
        local = instante(linha["visitado_em"]).astimezone(BRASILIA)
        assert local.weekday() < 5 and 8 <= local.hour < 17
        assert REFERENCIA - timedelta(days=45) <= instante(linha["visitado_em"]) <= REFERENCIA


def test_pontos_ficam_dentro_do_proprio_setor(resultado, setores) -> None:
    poligonos = {s.cd_setor: s.poligono for s in setores}
    for linha in resultado.visitas + resultado.denuncias:
        assert contains_xy(poligonos[linha["cd_setor"]], float(linha["lon"]), float(linha["lat"]))


def test_setores_sem_visita_nao_tem_visitas_nos_30_dias(resultado) -> None:
    cenarios = {c["cd_setor"]: c["cenario"] for c in resultado.cenarios}
    limite = REFERENCIA - timedelta(days=30)
    recentes = {v["cd_setor"] for v in resultado.visitas if instante(v["visitado_em"]) > limite}

    assert not {cd for cd, c in cenarios.items() if c in (SEM_VISITA, SEM_VISITA_RISCO_ALTO)} & recentes


def test_ao_menos_5_pontos_cegos_planejados_entre_os_25_de_maior_risco(resultado, setores) -> None:
    topo = {s.cd_setor for s in sorted(setores, key=lambda s: -s.risco)[:25]}
    planejados = {c["cd_setor"] for c in resultado.cenarios if c["cenario"] == SEM_VISITA_RISCO_ALTO}

    assert len(planejados) >= 5 and planejados <= topo


def test_cobertura_e_foco_dos_visitados_nas_faixas(resultado, setores) -> None:
    domicilios = {s.cd_setor: s.domicilios for s in setores}
    cenarios = {c["cd_setor"]: c["cenario"] for c in resultado.cenarios}
    trabalhadas, focos = contar_trabalhadas_30d(resultado.visitas)
    for cd, cenario in cenarios.items():
        if cenario in NAO_VISITADOS:
            continue
        assert 0.10 <= trabalhadas[cd] / domicilios[cd] <= 0.60
        assert 0 <= focos[cd] / trabalhadas[cd] <= 0.08


def contar_trabalhadas_30d(visitas: list[dict[str, str]]) -> tuple[Counter[str], Counter[str]]:
    limite = REFERENCIA - timedelta(days=30)
    recentes = [v for v in visitas if v["situacao"] == "trabalhado" and instante(v["visitado_em"]) > limite]
    return Counter(v["cd_setor"] for v in recentes), Counter(v["cd_setor"] for v in recentes if v["tem_foco"] == "true")


def test_pontos_estrategicos_70_em_dia_e_30_vencidos(resultado) -> None:
    ultimas: dict[str, datetime] = defaultdict(lambda: datetime.min.replace(tzinfo=timezone.utc))
    for v in resultado.visitas:
        if v["pe_id_externo"]:
            ultimas[v["pe_id_externo"]] = max(ultimas[v["pe_id_externo"]], instante(v["visitado_em"]))
    em_dia = sum(u >= REFERENCIA - timedelta(days=15) for u in ultimas.values())

    assert len(ultimas) == len(ler_pontos())
    assert abs(em_dia / len(ultimas) - 0.70) <= 0.05


def test_toda_visita_com_foco_tem_deposito_e_so_ela(resultado) -> None:
    com_foco = {v["id_externo"] for v in resultado.visitas if v["tem_foco"] == "true"}
    quantidades = Counter()
    for f in resultado.focos:
        quantidades[f["visita_id_externo"]] += int(f["quantidade"])

    assert set(quantidades) == com_foco
    assert all(1 <= q <= 3 for q in quantidades.values())


def test_denuncias_simuladas_sem_dado_pessoal(resultado) -> None:
    cenarios = {c["cd_setor"]: c["cenario"] for c in resultado.cenarios}

    assert 30 <= len(resultado.denuncias) <= 50
    assert all(d["descricao"] in simular.TEXTOS_DENUNCIA and d["origem"] == "simulado" for d in resultado.denuncias)
    assert sum(cenarios[d["cd_setor"]] in (SEM_VISITA, SEM_VISITA_RISCO_ALTO) for d in resultado.denuncias) >= 5
