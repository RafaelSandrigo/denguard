import numpy as np
from numpy.random import Generator
from pyproj import Transformer
import shapely
from shapely import contains_xy
from shapely.geometry.base import BaseGeometry

CRS_METRICO = "EPSG:31982"
CASAS_DECIMAIS = 7
PARA_METRICO = Transformer.from_crs("EPSG:4326", CRS_METRICO, always_xy=True)
PARA_GRAUS = Transformer.from_crs(CRS_METRICO, "EPSG:4326", always_xy=True)


def para_metrico(geometria: BaseGeometry) -> BaseGeometry:
    return shapely.transform(geometria, lambda xy: np.column_stack(PARA_METRICO.transform(xy[:, 0], xy[:, 1])))


def sortear_pontos(rng: Generator, poligono: BaseGeometry, poligono_metrico: BaseGeometry, n: int) -> np.ndarray:
    aceitos = np.empty((0, 2))
    while len(aceitos) < n:
        aceitos = np.vstack([aceitos, sortear_lote(rng, poligono, poligono_metrico, n)])
    return aceitos[:n]


def sortear_lote(rng: Generator, poligono: BaseGeometry, poligono_metrico: BaseGeometry, n: int) -> np.ndarray:
    minx, miny, maxx, maxy = poligono_metrico.bounds
    tamanho = 2 * n + 8
    lon, lat = PARA_GRAUS.transform(rng.uniform(minx, maxx, tamanho), rng.uniform(miny, maxy, tamanho))
    lon, lat = np.round(lon, CASAS_DECIMAIS), np.round(lat, CASAS_DECIMAIS)
    dentro = contains_xy(poligono, lon, lat)
    return np.column_stack([lon[dentro], lat[dentro]])


def todos_dentro(poligono: BaseGeometry, lon: list[float], lat: list[float]) -> bool:
    return bool(np.all(contains_xy(poligono, np.asarray(lon), np.asarray(lat))))
