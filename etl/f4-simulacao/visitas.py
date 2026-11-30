from collections import Counter
from dataclasses import dataclass
from datetime import datetime

from numpy.random import Generator

import geo
from datas import Janela, sortear_instantes_uteis
from entrada import Ponto, Setor
from pontos import grupo_deposito

TIPOS_IMOVEL = ["residencia", "comercio", "terreno_baldio", "outro"]
PESOS_TIPO_IMOVEL = [0.85, 0.08, 0.05, 0.02]
FRACAO_NAO_TRABALHADAS = 0.10
SITUACOES_NAO_TRABALHADAS = ["fechado", "recusado"]
PESOS_NAO_TRABALHADAS = [0.7, 0.3]
TOTAL_AGENTES = 12
GRUPO_RESIDENCIA = "residencia"
DEPOSITOS = {
    "residencia": (["A1", "A2", "B", "C", "D1", "D2", "E"], [0.10, 0.30, 0.35, 0.10, 0.03, 0.07, 0.05]),
    "borracharia": (["D1", "D2", "B", "C"], [0.70, 0.15, 0.10, 0.05]),
    "ferro_velho": (["D2", "D1", "B", "C"], [0.60, 0.20, 0.15, 0.05]),
    "outro_pe": (["B", "D2", "C", "D1"], [0.40, 0.30, 0.20, 0.10]),
}


@dataclass(frozen=True)
class Visita:
    cd_setor: str
    tipo_imovel: str
    situacao: str
    tem_foco: bool
    agente: str
    lon: float
    lat: float
    visitado_em: datetime
    pe_id_externo: str = ""
    grupo_deposito: str = GRUPO_RESIDENCIA


def sortear_agente(rng: Generator) -> str:
    return f"ACE-{int(rng.integers(1, TOTAL_AGENTES + 1)):02d}"


def visitas_do_setor(rng: Generator, setor: Setor, trabalhadas: int, focos: int, janela: Janela) -> list[Visita]:
    extras = round(FRACAO_NAO_TRABALHADAS * trabalhadas)
    total = trabalhadas + extras
    pontos = geo.sortear_pontos(rng, setor.poligono, setor.poligono_metrico, total)
    instantes = sortear_instantes_uteis(rng, janela, total)
    situacoes = ["trabalhado"] * trabalhadas + [str(s) for s in rng.choice(SITUACOES_NAO_TRABALHADAS, size=extras, p=PESOS_NAO_TRABALHADAS)]
    tipos = [str(t) for t in rng.choice(TIPOS_IMOVEL, size=total, p=PESOS_TIPO_IMOVEL)]
    com_foco = set(rng.choice(trabalhadas, size=focos, replace=False).tolist()) if focos else set()
    return [
        Visita(setor.cd_setor, tipos[i], situacoes[i], i in com_foco, sortear_agente(rng), float(pontos[i, 0]), float(pontos[i, 1]), instantes[i])
        for i in range(total)
    ]


def vistoria_do_ponto(rng: Generator, ponto: Ponto, setor: Setor, janela: Janela, tem_foco: bool) -> Visita:
    lon, lat = coordenada_do_ponto(rng, ponto, setor)
    instante = sortear_instantes_uteis(rng, janela, 1)[0]
    return Visita(
        cd_setor=ponto.cd_setor,
        tipo_imovel="ponto_estrategico",
        situacao="trabalhado",
        tem_foco=tem_foco,
        agente=sortear_agente(rng),
        lon=lon,
        lat=lat,
        visitado_em=instante,
        pe_id_externo=ponto.id_externo,
        grupo_deposito=grupo_deposito(ponto.categoria),
    )


def coordenada_do_ponto(rng: Generator, ponto: Ponto, setor: Setor) -> tuple[float, float]:
    if ponto.lon is not None and ponto.lat is not None:
        return ponto.lon, ponto.lat
    sorteado = geo.sortear_pontos(rng, setor.poligono, setor.poligono_metrico, 1)[0]
    return float(sorteado[0]), float(sorteado[1])


def sortear_depositos(rng: Generator, grupo: str) -> list[tuple[str, int]]:
    tipos, pesos = DEPOSITOS[grupo]
    sorteados = rng.choice(tipos, size=int(rng.integers(1, 4)), p=pesos)
    return sorted(Counter(str(t) for t in sorteados).items())
