from filtrar import classificar


def test_cnae_principal_de_empresa_entra():
    resultado = classificar("4520006", "", "2062", "BORRACHARIA EXEMPLO LTDA", "")
    assert resultado["categoria"] == "borracharia"
    assert resultado["via"] == "principal"
    assert resultado["mei"] is False


def test_mei_identificado_pela_natureza_juridica():
    resultado = classificar("4520005", "", "2135", "12.345.678 FULANO DE TAL", "")
    assert resultado["mei"] is True
    assert resultado["pessoa_fisica"] is True


def test_secundario_de_empresa_sem_palavra_do_ramo_sai():
    assert classificar("4781400", "4530705", "2062", "CALCADOS EXEMPLO EXPORTADORA LTDA", "") is None


def test_secundario_de_empresa_com_palavra_do_ramo_entra():
    resultado = classificar("4731800", "4520005", "2062", "AUTO POSTO EXEMPLO LTDA", "")
    assert resultado["categoria"] == "lava_rapido"
    assert resultado["via"] == "secundaria"


def test_secundario_de_mei_entra_sem_palavra_do_ramo():
    resultado = classificar("4530703", "4530704", "2135", "12.345.678 FULANO DE TAL", "")
    assert resultado["categoria"] == "desmanche"
    assert resultado["mei"] is True


def test_sem_cnae_da_lista_sai():
    assert classificar("4781400", "4782201", "2062", "LOJA EXEMPLO LTDA", "") is None
