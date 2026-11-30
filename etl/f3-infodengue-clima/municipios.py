from dataclasses import dataclass


@dataclass(frozen=True)
class Municipio:
    geocode: str
    nome: str
    lat: float
    lon: float


MUNICIPIOS: list[Municipio] = [
    Municipio(geocode="3506508", nome="Birigui", lat=-21.29, lon=-50.34),
]
