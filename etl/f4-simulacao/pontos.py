from collections import Counter
from datetime import datetime

import numpy as np
from numpy.random import Generator

from cenarios import COBERTURA_BAIXA, SEM_VISITA, SEM_VISITA_RISCO_ALTO, TAXA_FOCO_MAXIMA, focos_permitidos
from datas import Janela, janela_relativa
from entrada import Ponto

RECENTE = "recente"
VENCIDO_30D = "vencido_30d"
VENCIDO_ANTIGO = "vencido_antigo"
DIAS_POR_CLASSE = {RECENTE: (0, 15), VENCIDO_30D: (16, 29), VENCIDO_ANTIGO: (31, 45)}
GRUPO_POR_CATEGORIA = {
    "borracharia": "borracharia",
    "pneus": "borracharia",
    "desmanche": "ferro_velho",
    "sucata_reciclagem": "ferro_velho",
}
GRUPO_PADRAO = "outro_pe"
FAIXA_FOCO_GRUPO_CRITICO = (0.15, 0.25)
TAXA_FOCO_OUTRO_PE = 0.05
CENARIOS_SEM_VISITA = frozenset({SEM_VISITA, SEM_VISITA_RISCO_ALTO})


def grupo_deposito(categoria: str) -> str:
    return GRUPO_POR_CATEGORIA.get(categoria, GRUPO_PADRAO)


def janela_da_classe(classe: str, referencia: datetime) -> Janela:
    return janela_relativa(referencia, *DIAS_POR_CLASSE[classe])


def classificar_vistorias(
    rng: Generator, pontos: list[Ponto], cenarios: dict[str, str], fracao_vencidos: float, peso_cobertura_baixa: float
) -> list[str]:
    forcados = [i for i, p in enumerate(pontos) if cenarios[p.cd_setor] in CENARIOS_SEM_VISITA]
    livres = [i for i, p in enumerate(pontos) if cenarios[p.cd_setor] not in CENARIOS_SEM_VISITA]
    vagas = max(round(fracao_vencidos * len(pontos)) - len(forcados), 0)
    pesos = np.array([peso_cobertura_baixa if cenarios[pontos[i].cd_setor] == COBERTURA_BAIXA else 1.0 for i in livres])
    escolhidos = rng.choice(livres, size=vagas, replace=False, p=pesos / pesos.sum())
    classes = [RECENTE] * len(pontos)
    for i in forcados:
        classes[i] = VENCIDO_ANTIGO
    for i in sorted(escolhidos.tolist()):
        classes[i] = VENCIDO_30D if rng.random() < 0.5 else VENCIDO_ANTIGO
    return classes


def orcamento_de_focos(trabalhadas_por_setor: dict[str, int]) -> dict[str, int]:
    return {cd: focos_permitidos(n, TAXA_FOCO_MAXIMA) for cd, n in trabalhadas_por_setor.items()}


def sortear_focos_pe(rng: Generator, pontos: list[Ponto], classes: list[str], orcamento: dict[str, int]) -> list[bool]:
    com_foco = [False] * len(pontos)
    grupos = sorted({grupo_deposito(p.categoria) for p in pontos})
    for grupo in grupos:
        indices = [i for i, p in enumerate(pontos) if grupo_deposito(p.categoria) == grupo]
        alvo = round(taxa_do_grupo(rng, grupo) * len(indices))
        for i in escolher_com_orcamento(rng, indices, pontos, classes, orcamento, alvo):
            com_foco[i] = True
    return com_foco


def taxa_do_grupo(rng: Generator, grupo: str) -> float:
    if grupo == GRUPO_PADRAO:
        return TAXA_FOCO_OUTRO_PE
    return float(rng.uniform(*FAIXA_FOCO_GRUPO_CRITICO))


def escolher_com_orcamento(
    rng: Generator, indices: list[int], pontos: list[Ponto], classes: list[str], orcamento: dict[str, int], alvo: int
) -> list[int]:
    escolhidos = []
    for i in rng.permutation(indices).tolist():
        if len(escolhidos) == alvo:
            break
        if consumir_orcamento(pontos[i], classes[i], orcamento):
            escolhidos.append(i)
    return escolhidos


def consumir_orcamento(ponto: Ponto, classe: str, orcamento: dict[str, int]) -> bool:
    if classe == VENCIDO_ANTIGO:
        return True
    if orcamento.get(ponto.cd_setor, 0) <= 0:
        return False
    orcamento[ponto.cd_setor] -= 1
    return True


def contar_nos_30d(pontos: list[Ponto], classes: list[str], marcados: list[bool] | None = None) -> Counter[str]:
    marcas = marcados if marcados is not None else [True] * len(pontos)
    return Counter(p.cd_setor for p, c, m in zip(pontos, classes, marcas, strict=True) if c != VENCIDO_ANTIGO and m)
