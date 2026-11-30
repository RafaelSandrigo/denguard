import math
from collections import Counter
from dataclasses import dataclass

import numpy as np
from numpy.random import Generator

from entrada import Setor

SEM_VISITA_RISCO_ALTO = "SEM_VISITA_RISCO_ALTO"
SEM_VISITA = "SEM_VISITA"
SEM_DOMICILIO = "SEM_DOMICILIO"
COBERTURA_BAIXA = "COBERTURA_BAIXA"
FOCO_ALTO = "FOCO_ALTO"
NORMAL = "NORMAL"
NAO_VISITADOS = frozenset({SEM_VISITA_RISCO_ALTO, SEM_VISITA, SEM_DOMICILIO})
FAIXAS_COBERTURA = {COBERTURA_BAIXA: (0.10, 0.20), FOCO_ALTO: (0.20, 0.60), NORMAL: (0.20, 0.60)}
TAXA_FOCO_MAXIMA = 0.08
FAIXA_FOCO_ALTO = (0.06, 0.08)
FOLGA = 1e-9


@dataclass(frozen=True)
class Proporcoes:
    top_risco: int = 25
    sem_visita_risco_alto: int = 8
    fracao_sem_visita: float = 0.40
    peso_sem_visita_sem_pe: float = 3.0
    fracao_cobertura_baixa: float = 0.15
    fracao_foco_alto: float = 0.10
    fracao_pe_vencidos: float = 0.30
    peso_vencido_cobertura_baixa: float = 4.0


@dataclass(frozen=True)
class Alvo:
    trabalhadas: int
    taxa_foco: float


def faixa_inteira(domicilios: int, faixa: tuple[float, float]) -> tuple[int, int]:
    return math.ceil(faixa[0] * domicilios - FOLGA), math.floor(faixa[1] * domicilios + FOLGA)


def cabe_na_faixa(domicilios: int, cenario: str) -> bool:
    minimo, maximo = faixa_inteira(domicilios, FAIXAS_COBERTURA[cenario])
    return 0 < minimo <= maximo


def atribuir_cenarios(rng: Generator, setores: list[Setor], pe_por_setor: Counter[str], prop: Proporcoes) -> dict[str, str]:
    cenarios = {s.cd_setor: SEM_DOMICILIO for s in setores if s.domicilios == 0}
    cenarios |= escolher_risco_alto(rng, livres(setores, cenarios), prop)
    cenarios |= escolher_sem_visita(rng, livres(setores, cenarios), len(setores), pe_por_setor, prop)
    cenarios |= escolher_visitados(rng, livres(setores, cenarios), prop)
    return dict(sorted(cenarios.items()))


def livres(setores: list[Setor], cenarios: dict[str, str]) -> list[Setor]:
    return [s for s in setores if s.cd_setor not in cenarios]


def escolher_risco_alto(rng: Generator, setores: list[Setor], prop: Proporcoes) -> dict[str, str]:
    topo = sorted(setores, key=lambda s: (-s.risco, s.cd_setor))[: prop.top_risco]
    escolhidos = rng.choice(len(topo), size=prop.sem_visita_risco_alto, replace=False)
    return {topo[i].cd_setor: SEM_VISITA_RISCO_ALTO for i in sorted(escolhidos)}


def escolher_sem_visita(rng: Generator, setores: list[Setor], total: int, pe_por_setor: Counter[str], prop: Proporcoes) -> dict[str, str]:
    obrigatorios = [s for s in setores if not cabe_na_faixa(s.domicilios, NORMAL)]
    opcionais = [s for s in setores if cabe_na_faixa(s.domicilios, NORMAL)]
    vagas = max(round(prop.fracao_sem_visita * total) - prop.sem_visita_risco_alto - len(obrigatorios), 0)
    pesos = np.array([prop.peso_sem_visita_sem_pe if pe_por_setor[s.cd_setor] == 0 else 1.0 for s in opcionais])
    escolhidos = rng.choice(len(opcionais), size=vagas, replace=False, p=pesos / pesos.sum())
    return {s.cd_setor: SEM_VISITA for s in obrigatorios + [opcionais[i] for i in sorted(escolhidos)]}


def escolher_visitados(rng: Generator, setores: list[Setor], prop: Proporcoes) -> dict[str, str]:
    ordem = [setores[i] for i in rng.permutation(len(setores))]
    n_baixa = round(prop.fracao_cobertura_baixa * len(setores))
    n_foco = round(prop.fracao_foco_alto * len(setores))
    baixa = [s for s in ordem if cabe_na_faixa(s.domicilios, COBERTURA_BAIXA)][:n_baixa]
    codigos_baixa = {s.cd_setor for s in baixa}
    restantes = [s for s in ordem if s.cd_setor not in codigos_baixa]
    cenarios = {s.cd_setor: COBERTURA_BAIXA for s in baixa}
    cenarios |= {s.cd_setor: FOCO_ALTO for s in restantes[:n_foco]}
    return cenarios | {s.cd_setor: NORMAL for s in restantes[n_foco:]}


def sortear_alvo(rng: Generator, setor: Setor, cenario: str) -> Alvo:
    if cenario in NAO_VISITADOS:
        return Alvo(0, 0.0)
    minimo, maximo = faixa_inteira(setor.domicilios, FAIXAS_COBERTURA[cenario])
    cobertura = rng.uniform(*FAIXAS_COBERTURA[cenario])
    trabalhadas = int(np.clip(round(cobertura * setor.domicilios), minimo, maximo))
    return Alvo(trabalhadas, sortear_taxa_foco(rng, setor, cenario))


def sortear_taxa_foco(rng: Generator, setor: Setor, cenario: str) -> float:
    if cenario == FOCO_ALTO:
        return float(rng.uniform(*FAIXA_FOCO_ALTO))
    bruta = TAXA_FOCO_MAXIMA * setor.risco**0.7 + rng.normal(0, 0.01)
    return float(np.clip(bruta, 0, TAXA_FOCO_MAXIMA))


def focos_permitidos(trabalhadas: int, taxa: float) -> int:
    return math.floor(taxa * trabalhadas + FOLGA)
