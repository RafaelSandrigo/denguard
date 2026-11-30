from datetime import datetime, timezone

import pytest

from datas import ler_ancora, ultimo_instante_util


@pytest.mark.parametrize(
    ("ancora", "esperado"),
    [
        (datetime(2026, 11, 25, 15, 0, tzinfo=timezone.utc), datetime(2026, 11, 25, 15, 0, tzinfo=timezone.utc)),
        (datetime(2026, 11, 25, 22, 0, tzinfo=timezone.utc), datetime(2026, 11, 25, 19, 59, 59, tzinfo=timezone.utc)),
        (datetime(2026, 11, 25, 10, 0, tzinfo=timezone.utc), datetime(2026, 11, 24, 19, 59, 59, tzinfo=timezone.utc)),
        (datetime(2026, 11, 30, 3, 0, tzinfo=timezone.utc), datetime(2026, 11, 27, 19, 59, 59, tzinfo=timezone.utc)),
    ],
    ids=["no expediente", "depois das 17h", "antes das 8h", "fim de semana"],
)
def test_ultimo_instante_util(ancora: datetime, esperado: datetime) -> None:
    assert ultimo_instante_util(ancora) == esperado


def test_ler_ancora_trunca_no_minuto_e_assume_utc() -> None:
    assert ler_ancora("2026-11-30T12:34:56.789") == datetime(2026, 11, 30, 12, 34, tzinfo=timezone.utc)


def test_ler_ancora_converte_fuso_para_utc() -> None:
    assert ler_ancora("2026-11-30T09:00:00-03:00") == datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)
