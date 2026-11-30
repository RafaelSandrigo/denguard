import csv
import io
import re
import sys
import unicodedata
import zipfile
from collections import Counter
from pathlib import Path

BASE = Path(__file__).resolve().parent
BRUTOS = BASE / "brutos"
SAIDA = BASE / "saida"

COD_MUN = "6229"
UF = "SP"
NATUREZA_EMPRESARIO_INDIVIDUAL = "2135"

CATEGORIAS = {
    "4520006": "borracharia",
    "4520005": "lava_rapido",
    "4530705": "pneus",
    "4530702": "pneus",
    "2212900": "pneus",
    "4530704": "desmanche",
    "4687701": "sucata_reciclagem",
    "4687702": "sucata_reciclagem",
    "4687703": "sucata_reciclagem",
    "3831901": "sucata_reciclagem",
    "3831999": "sucata_reciclagem",
    "3832700": "sucata_reciclagem",
    "3839499": "sucata_reciclagem",
    "9603301": "cemiterio",
    "3811400": "outro",
    "3821100": "outro",
}

PALAVRAS_DO_RAMO = ["PNEU", "BORRACH", "RECAP", "RECAUCH", "LAVA", "JATO", "LAVAGEM", "ESTETICA AUTO",
                    "POSTO", "COMBUSTIV", "SUCATA", "FERRO VELHO", "RECICL", "RESIDUO", "DESMONT",
                    "DESMANCHE", "AUTO PECA", "AUTOPECA", "AUTO CENTER", "MECANICA", "AUTOMOTIV",
                    "CEMITERIO", "FUNERAR", "CACAMBA", "ENTULHO", "AMBIENTAL", "COLETA"]
REGEX_RAMO = re.compile(r"\b(" + "|".join(PALAVRAS_DO_RAMO) + ")")

COLUNAS = ["cnpj", "cnpj_basico", "nome_fantasia", "natureza_juridica", "pessoa_fisica", "via",
           "cnae", "cnae_descricao", "categoria", "tipo_logradouro", "logradouro", "numero",
           "bairro", "cep", "uf"]


def ler_zip(caminho):
    with zipfile.ZipFile(caminho) as zf, zf.open(zf.namelist()[0]) as f:
        yield from csv.reader(io.TextIOWrapper(f, encoding="latin-1"), delimiter=";")


def normalizar(texto):
    return unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode().upper().strip()


def tem_cpf(texto):
    return re.search(r"\d{8,}", re.sub(r"[.\-/\s]", "", texto)) is not None


def do_ramo(*textos):
    return REGEX_RAMO.search(normalizar(" ".join(textos))) is not None


def so_nome_do_dono(fantasia, razao):
    base = re.sub(r"[\s.]+(LTDA|EIRELI|ME|EPP)\.?$", "", normalizar(razao)).strip()
    return bool(fantasia) and normalizar(fantasia) == base and not do_ramo(fantasia)


def escolher_cnae(principal, secundarios):
    codigos = [principal] + [x for x in secundarios.split(",") if x]
    cnae = next((x for x in codigos if x in CATEGORIAS), None)
    if not cnae:
        return None
    return cnae, "principal" if cnae == principal else "secundaria"


def classificar(principal, secundarios, natureza, razao, fantasia):
    escolha = escolher_cnae(principal, secundarios)
    if not escolha:
        return None
    cnae, via = escolha
    pessoa_fisica = natureza in ("", NATUREZA_EMPRESARIO_INDIVIDUAL) or tem_cpf(razao) or tem_cpf(fantasia)
    if via == "secundaria" and not pessoa_fisica and not do_ramo(razao, fantasia):
        return None
    return {
        "cnae": cnae,
        "categoria": CATEGORIAS[cnae],
        "via": via,
        "mei": natureza == NATUREZA_EMPRESARIO_INDIVIDUAL,
        "pessoa_fisica": pessoa_fisica,
    }


def ler_candidatos(arquivos):
    candidatos = []
    for z in arquivos:
        for c in ler_zip(z):
            if c[19] != UF or c[20] != COD_MUN:
                continue
            if c[5].strip().lstrip("0") != "2":
                continue
            if not escolher_cnae(c[11], c[12]):
                continue
            candidatos.append({
                "cnpj": c[0].zfill(8) + c[1].zfill(4) + c[2].zfill(2),
                "cnpj_basico": c[0].zfill(8),
                "nome_fantasia": c[4].strip(),
                "cnae_principal": c[11],
                "cnaes_secundarios": c[12],
                "tipo_logradouro": c[13].strip(),
                "logradouro": c[14].strip(),
                "numero": c[15].strip(),
                "bairro": c[17].strip(),
                "cep": c[18].strip(),
                "uf": c[19],
            })
        print("ok:", z.name)
    return candidatos


def ler_empresas(arquivos, alvo):
    empresas = {}
    for z in arquivos:
        for c in ler_zip(z):
            chave = c[0].zfill(8)
            if chave in alvo:
                empresas[chave] = (c[1].strip(), c[2].strip())
        print("ok:", z.name)
    return empresas


def montar_linhas(candidatos, empresas, descricoes):
    linhas = []
    descartados = Counter()
    for cand in candidatos:
        razao, natureza = empresas.get(cand["cnpj_basico"], ("", ""))
        resultado = classificar(cand["cnae_principal"], cand["cnaes_secundarios"], natureza, razao,
                                cand["nome_fantasia"])
        if not resultado:
            cnae, _ = escolher_cnae(cand["cnae_principal"], cand["cnaes_secundarios"])
            descartados[CATEGORIAS[cnae]] += 1
            continue
        esconder_nome = resultado["pessoa_fisica"] or so_nome_do_dono(cand["nome_fantasia"], razao)
        linhas.append({
            **cand,
            "nome_fantasia": "" if esconder_nome else cand["nome_fantasia"],
            "natureza_juridica": natureza,
            "pessoa_fisica": int(resultado["pessoa_fisica"]),
            "via": resultado["via"],
            "cnae": resultado["cnae"],
            "cnae_descricao": descricoes[resultado["cnae"]],
            "categoria": resultado["categoria"],
        })
    return linhas, descartados


def main():
    arquivos_estab = sorted(BRUTOS.glob("Estabelecimentos*.zip"))
    arquivos_emp = sorted(BRUTOS.glob("Empresas*.zip"))
    if len(arquivos_estab) != 10 or len(arquivos_emp) != 10:
        sys.exit(f"Esperava 10 Estabelecimentos e 10 Empresas, achei {len(arquivos_estab)} e {len(arquivos_emp)}")

    descricoes = {l[0]: l[1] for l in ler_zip(BRUTOS / "Cnaes.zip")}
    faltando = [c for c in CATEGORIAS if c not in descricoes]
    if faltando:
        sys.exit(f"CNAE inexistente na tabela da Receita: {faltando}")

    candidatos = ler_candidatos(arquivos_estab)
    empresas = ler_empresas(arquivos_emp, {c["cnpj_basico"] for c in candidatos})
    linhas, descartados = montar_linhas(candidatos, empresas, descricoes)

    SAIDA.mkdir(exist_ok=True)
    with open(SAIDA / "estabelecimentos_birigui.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLUNAS, extrasaction="ignore")
        w.writeheader()
        w.writerows(linhas)

    print("\nMANTIDOS")
    for cat, n in Counter(l["categoria"] for l in linhas).most_common():
        print(f"{n:4d}  {cat}")
    print("\nDESCARTADOS (empresa com CNAE secundario sem palavra do ramo)")
    for cat, n in descartados.most_common():
        print(f"{n:4d}  {cat}")
    print(f"\nTOTAL: {len(linhas)}  (candidatos: {len(candidatos)})")
    print(f"mei: {sum(l['natureza_juridica'] == NATUREZA_EMPRESARIO_INDIVIDUAL for l in linhas)}")


if __name__ == "__main__":
    main()
