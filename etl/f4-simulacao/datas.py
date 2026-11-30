from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone

from numpy.random import Generator

BRASILIA = timezone(timedelta(hours=-3))
INICIO_EXPEDIENTE = time(8)
ULTIMO_SEGUNDO_EXPEDIENTE = time(16, 59, 59)
SEGUNDOS_INICIO = 8 * 3600
SEGUNDOS_FIM = 17 * 3600


@dataclass(frozen=True)
class Janela:
    inicio: datetime
    fim: datetime


def janela_relativa(referencia: datetime, dias_min: int, dias_max: int) -> Janela:
    return Janela(referencia - timedelta(days=dias_max), referencia - timedelta(days=dias_min))


def ler_ancora(texto: str | None) -> datetime:
    instante = datetime.now(timezone.utc) if texto is None else datetime.fromisoformat(texto)
    if instante.tzinfo is None:
        instante = instante.replace(tzinfo=timezone.utc)
    return instante.astimezone(timezone.utc).replace(second=0, microsecond=0)


def ultimo_instante_util(ancora: datetime) -> datetime:
    local = ancora.astimezone(BRASILIA)
    candidato = min(local, datetime.combine(local.date(), ULTIMO_SEGUNDO_EXPEDIENTE, BRASILIA))
    while candidato.weekday() >= 5 or candidato.timetz() < INICIO_EXPEDIENTE.replace(tzinfo=BRASILIA):
        candidato = datetime.combine(candidato.date() - timedelta(days=1), ULTIMO_SEGUNDO_EXPEDIENTE, BRASILIA)
    return candidato.astimezone(timezone.utc)


def dias_uteis(janela: Janela) -> list[date]:
    dia = janela.inicio.astimezone(BRASILIA).date()
    ultimo = janela.fim.astimezone(BRASILIA).date()
    dias = []
    while dia <= ultimo:
        if dia.weekday() < 5:
            dias.append(dia)
        dia += timedelta(days=1)
    if not dias:
        raise ValueError(f"janela sem dia útil: {janela}; esperado ao menos um dia de segunda a sexta")
    return dias


def sortear_instantes_uteis(rng: Generator, janela: Janela, n: int) -> list[datetime]:
    dias = dias_uteis(janela)
    return [sortear_instante_util(rng, janela, dias) for _ in range(n)]


def sortear_instante_util(rng: Generator, janela: Janela, dias: list[date]) -> datetime:
    while True:
        dia = dias[int(rng.integers(len(dias)))]
        segundos = int(rng.integers(SEGUNDOS_INICIO, SEGUNDOS_FIM))
        instante = datetime.combine(dia, time(), BRASILIA) + timedelta(seconds=segundos)
        if janela.inicio <= instante <= janela.fim:
            return instante.astimezone(timezone.utc)


def sortear_instante_livre(rng: Generator, janela: Janela) -> datetime:
    segundos = int((janela.fim - janela.inicio).total_seconds())
    return janela.inicio + timedelta(seconds=int(rng.integers(0, segundos + 1)))


def formatar_utc(instante: datetime) -> str:
    return instante.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
