from shapely.geometry import box

from montar_csv import ponto_cnpj, ponto_manual

CHAVE = b"chave-de-teste-com-pelo-menos-32-bytes"
SETOR = "350650805000001"
SETORES = [(SETOR, box(-50.36, -21.30, -50.34, -21.28))]
DENTRO = ("-21.290000", "-50.350000")
FORA = ("-21.400000", "-50.500000")


def estabelecimento(natureza_juridica="2062"):
    return {
        "cnpj": "00000000000191",
        "natureza_juridica": natureza_juridica,
        "nome_fantasia": "BORRACHARIA EXEMPLO",
        "cnae_descricao": "Serviços de borracharia para veículos automotores",
        "cnae": "4520006",
        "categoria": "borracharia",
        "endereco": "Rua Exemplo, 100",
    }


def manual(lat, lon):
    return {"nome": "Cemitério Exemplo", "cnae": "", "categoria": "cemiterio",
            "endereco": "Rua Exemplo, 200", "lat": lat, "lon": lon}


def test_ponto_cnpj_dentro_dos_setores_fica_ativo():
    ponto = ponto_cnpj(estabelecimento(), *DENTRO, "rua", CHAVE, SETORES)
    assert ponto["cd_setor"] == SETOR
    assert ponto["ativo"] == "true"


def test_ponto_cnpj_fora_dos_setores_fica_inativo():
    ponto = ponto_cnpj(estabelecimento(), *FORA, "rua", CHAVE, SETORES)
    assert ponto["cd_setor"] == ""
    assert ponto["ativo"] == "false"


def test_mei_fora_dos_setores_fica_inativo():
    ponto = ponto_cnpj(estabelecimento(natureza_juridica="2135"), *FORA, "rua", CHAVE, SETORES)
    assert ponto["mei"] == "true"
    assert ponto["ativo"] == "false"


def test_ponto_manual_dentro_dos_setores_fica_ativo():
    ponto = ponto_manual(manual(*DENTRO), CHAVE, SETORES)
    assert ponto["cd_setor"] == SETOR
    assert ponto["ativo"] == "true"


def test_ponto_manual_fora_dos_setores_fica_inativo():
    ponto = ponto_manual(manual(*FORA), CHAVE, SETORES)
    assert ponto["cd_setor"] == ""
    assert ponto["ativo"] == "false"
