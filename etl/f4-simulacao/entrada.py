import csv
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from shapely.geometry import shape
from shapely.geometry.base import BaseGeometry

from geo import para_metrico

RAIZ_ETL = Path(__file__).resolve().parent.parent
SETORES_F1 = RAIZ_ETL / "f1-ibge" / "saida" / "setores_birigui.geojson"
PONTOS_F2 = RAIZ_ETL / "f2-cnpj" / "saida" / "pontos_estrategicos.csv"


@dataclass(frozen=True)
class Setor:
    cd_setor: str
    risco: float
    domicilios: int
    poligono: BaseGeometry
    poligono_metrico: BaseGeometry


@dataclass(frozen=True)
class Ponto:
    id_externo: str
    categoria: str
    cd_setor: str
    lon: float | None
    lat: float | None


def ler_setores(caminho: Path = SETORES_F1) -> list[Setor]:
    dados = json.loads(caminho.read_text(encoding="utf-8"))
    return sorted((para_setor(f) for f in dados["features"]), key=lambda s: s.cd_setor)


def para_setor(feature: dict[str, Any]) -> Setor:
    propriedades = feature["properties"]
    poligono = shape(feature["geometry"])
    return Setor(
        cd_setor=str(propriedades["cd_setor"]),
        risco=float(propriedades["risco_estrutural"]),
        domicilios=int(propriedades["domicilios"]),
        poligono=poligono,
        poligono_metrico=para_metrico(poligono),
    )


def ler_pontos(caminho: Path = PONTOS_F2) -> list[Ponto]:
    with caminho.open(encoding="utf-8", newline="") as arquivo:
        linhas = [linha for linha in csv.DictReader(arquivo) if linha["ativo"] == "true" and linha["cd_setor"]]
    return sorted((para_ponto(linha) for linha in linhas), key=lambda p: p.id_externo)


def para_ponto(linha: dict[str, str]) -> Ponto:
    return Ponto(
        id_externo=linha["id_externo"],
        categoria=linha["categoria"],
        cd_setor=str(linha["cd_setor"]),
        lon=float(linha["lon"]) if linha["lon"] else None,
        lat=float(linha["lat"]) if linha["lat"] else None,
    )
