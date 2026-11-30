import argparse
import csv
import logging
from collections import Counter
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path

import numpy as np
from numpy.random import Generator

import geo
from cenarios import NAO_VISITADOS, SEM_VISITA, SEM_VISITA_RISCO_ALTO, Alvo, Proporcoes, atribuir_cenarios, focos_permitidos, sortear_alvo
from datas import Janela, formatar_utc, janela_relativa, ler_ancora, sortear_instante_livre, ultimo_instante_util
from entrada import Ponto, Setor, ler_pontos, ler_setores
from json_log import configure_logging
from pontos import classificar_vistorias, contar_nos_30d, janela_da_classe, orcamento_de_focos, sortear_focos_pe
from visitas import Visita, sortear_depositos, visitas_do_setor, vistoria_do_ponto

logger = logging.getLogger("etl.f4")

SEED_PADRAO = 2026
SAIDA_DIR = Path(__file__).resolve().parent / "saida"
DIAS_VISITAS = 29
FAIXA_DENUNCIAS = (30, 50)
DENUNCIAS_SEM_VISITA = 5
PESO_EXTRA_DENUNCIA = 0.1
TEXTOS_DENUNCIA = [
    "Terreno baldio com acúmulo de lixo e entulho",
    "Piscina abandonada com água parada",
    "Pneus velhos expostos à chuva",
    "Caixa d'água destampada",
    "Calha entupida com água acumulada",
    "Recipientes descartados acumulando água na calçada",
    "Imóvel fechado com quintal cheio de recipientes",
    "Ferro-velho com sucata a céu aberto",
]
COLUNAS_VISITAS = ["id_externo", "cd_setor", "pe_id_externo", "tipo_imovel", "situacao", "tem_foco", "agente", "lat", "lon", "visitado_em", "origem"]
COLUNAS_FOCOS = ["visita_id_externo", "tipo_deposito", "quantidade", "foto_path"]
COLUNAS_DENUNCIAS = ["cd_setor", "lat", "lon", "descricao", "foto_path", "status", "visita_id", "origem", "criado_em"]
COLUNAS_CENARIOS = ["cd_setor", "cenario"]
Linha = dict[str, str]


@dataclass(frozen=True)
class Simulacao:
    visitas: list[Linha]
    focos: list[Linha]
    denuncias: list[Linha]
    cenarios: list[Linha]


def simular(setores: list[Setor], pontos: list[Ponto], seed: int, ancora: datetime, prop: Proporcoes = Proporcoes()) -> Simulacao:
    rng = np.random.default_rng(seed)
    referencia = ultimo_instante_util(ancora)
    por_setor = {s.cd_setor: s for s in setores}
    pontos = [p for p in pontos if p.cd_setor in por_setor]
    cenarios = atribuir_cenarios(rng, setores, Counter(p.cd_setor for p in pontos), prop)
    alvos = {s.cd_setor: sortear_alvo(rng, s, cenarios[s.cd_setor]) for s in setores}
    visitas = gerar_visitas(rng, por_setor, pontos, cenarios, alvos, referencia, prop)
    validar_visitas(visitas, por_setor, referencia)
    focos_por_visita = [sortear_depositos(rng, v.grupo_deposito) if v.tem_foco else [] for v in visitas]
    denuncias = gerar_denuncias(rng, setores, cenarios, janela_relativa(referencia, 0, DIAS_VISITAS))
    return Simulacao(
        visitas=[linha_visita(i, v) for i, v in enumerate(visitas, 1)],
        focos=[linha_foco(i, d) for i, depositos in enumerate(focos_por_visita, 1) for d in depositos],
        denuncias=denuncias,
        cenarios=[{"cd_setor": cd, "cenario": c} for cd, c in cenarios.items()],
    )


def gerar_visitas(
    rng: Generator, por_setor: dict[str, Setor], pontos: list[Ponto], cenarios: dict[str, str], alvos: dict[str, Alvo], referencia: datetime, prop: Proporcoes
) -> list[Visita]:
    classes = classificar_vistorias(rng, pontos, cenarios, prop.fracao_pe_vencidos, prop.peso_vencido_cobertura_baixa)
    focos_pe = sortear_focos_pe(rng, pontos, classes, orcamento_de_focos({cd: a.trabalhadas for cd, a in alvos.items()}))
    pe_30d = contar_nos_30d(pontos, classes)
    pe_focos_30d = contar_nos_30d(pontos, classes, focos_pe)
    janela = janela_relativa(referencia, 0, DIAS_VISITAS)
    visitas = []
    for cd, alvo in alvos.items():
        if cenarios[cd] in NAO_VISITADOS:
            continue
        trabalhadas = max(alvo.trabalhadas - pe_30d[cd], 0)
        focos = min(max(focos_permitidos(alvo.trabalhadas, alvo.taxa_foco) - pe_focos_30d[cd], 0), trabalhadas)
        visitas += visitas_do_setor(rng, por_setor[cd], trabalhadas, focos, janela)
    for ponto, classe, foco in zip(pontos, classes, focos_pe, strict=True):
        visitas.append(vistoria_do_ponto(rng, ponto, por_setor[ponto.cd_setor], janela_da_classe(classe, referencia), foco))
    return visitas


def validar_visitas(visitas: list[Visita], por_setor: dict[str, Setor], referencia: datetime) -> None:
    for cd in sorted({v.cd_setor for v in visitas}):
        do_setor = [v for v in visitas if v.cd_setor == cd]
        if not geo.todos_dentro(por_setor[cd].poligono, [v.lon for v in do_setor], [v.lat for v in do_setor]):
            raise AssertionError(f"visita fora do setor {cd}; esperado 100% dos pontos dentro do polígono")
    ultima = max(v.visitado_em for v in visitas)
    if not referencia - timedelta(days=1) < ultima <= referencia:
        raise AssertionError(f"última visita em {ultima}; esperado entre {referencia - timedelta(days=1)} e {referencia}")


def gerar_denuncias(rng: Generator, setores: list[Setor], cenarios: dict[str, str], janela: Janela) -> list[Linha]:
    total = int(rng.integers(FAIXA_DENUNCIAS[0], FAIXA_DENUNCIAS[1] + 1))
    sem_visita = [s for s in setores if cenarios[s.cd_setor] in (SEM_VISITA, SEM_VISITA_RISCO_ALTO)]
    escolhidos = sortear_setores(rng, sem_visita, DENUNCIAS_SEM_VISITA) + sortear_setores(rng, setores, total - DENUNCIAS_SEM_VISITA)
    return [linha_denuncia(rng, s, janela) for s in escolhidos]


def sortear_setores(rng: Generator, setores: list[Setor], n: int) -> list[Setor]:
    pesos = np.array([s.risco + PESO_EXTRA_DENUNCIA for s in setores])
    return [setores[i] for i in rng.choice(len(setores), size=n, replace=True, p=pesos / pesos.sum())]


def linha_denuncia(rng: Generator, setor: Setor, janela: Janela) -> Linha:
    lon, lat = geo.sortear_pontos(rng, setor.poligono, setor.poligono_metrico, 1)[0]
    return {
        "cd_setor": setor.cd_setor,
        "lat": f"{lat:.7f}",
        "lon": f"{lon:.7f}",
        "descricao": TEXTOS_DENUNCIA[int(rng.integers(len(TEXTOS_DENUNCIA)))],
        "foto_path": "",
        "status": "pendente",
        "visita_id": "",
        "origem": "simulado",
        "criado_em": formatar_utc(sortear_instante_livre(rng, janela)),
    }


def id_visita(numero: int) -> str:
    return f"sim-v-{numero:06d}"


def linha_visita(numero: int, visita: Visita) -> Linha:
    return {
        "id_externo": id_visita(numero),
        "cd_setor": visita.cd_setor,
        "pe_id_externo": visita.pe_id_externo,
        "tipo_imovel": visita.tipo_imovel,
        "situacao": visita.situacao,
        "tem_foco": "true" if visita.tem_foco else "false",
        "agente": visita.agente,
        "lat": f"{visita.lat:.7f}",
        "lon": f"{visita.lon:.7f}",
        "visitado_em": formatar_utc(visita.visitado_em),
        "origem": "simulado",
    }


def linha_foco(numero: int, deposito: tuple[str, int]) -> Linha:
    return {"visita_id_externo": id_visita(numero), "tipo_deposito": deposito[0], "quantidade": str(deposito[1]), "foto_path": ""}


def gravar_csv(caminho: Path, colunas: list[str], linhas: list[Linha]) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    with caminho.open("w", encoding="utf-8", newline="") as arquivo:
        escritor = csv.DictWriter(arquivo, fieldnames=colunas, lineterminator="\n")
        escritor.writeheader()
        escritor.writerows(linhas)


def gravar(simulacao: Simulacao, destino: Path) -> None:
    gravar_csv(destino / "visitas.csv", COLUNAS_VISITAS, simulacao.visitas)
    gravar_csv(destino / "focos.csv", COLUNAS_FOCOS, simulacao.focos)
    gravar_csv(destino / "denuncias.csv", COLUNAS_DENUNCIAS, simulacao.denuncias)


def ler_argumentos(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Gera visitas, focos e denúncias simulados para Birigui.")
    parser.add_argument("--seed", type=int, default=SEED_PADRAO)
    parser.add_argument("--ate", default=None, help="âncora em ISO 8601; padrão: agora em UTC, truncado no minuto")
    parser.add_argument("--saida", type=Path, default=SAIDA_DIR)
    parser.add_argument("--cenarios", type=Path, default=None, help="grava o cenário de cada setor neste CSV (fora de saida/)")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> None:
    configure_logging()
    args = ler_argumentos(argv)
    ancora = ler_ancora(args.ate)
    simulacao = simular(ler_setores(), ler_pontos(), args.seed, ancora)
    gravar(simulacao, args.saida)
    if args.cenarios is not None:
        gravar_csv(args.cenarios, COLUNAS_CENARIOS, simulacao.cenarios)
    contagens = {"visitas": len(simulacao.visitas), "focos": len(simulacao.focos), "denuncias": len(simulacao.denuncias)}
    logger.info("simulação gerada", extra={"context": {"seed": args.seed, "ancora": formatar_utc(ancora), **contagens}})


if __name__ == "__main__":
    main()
