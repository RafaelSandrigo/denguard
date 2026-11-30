import csv, io, re, sys, unicodedata, zipfile
from pathlib import Path
from collections import Counter

BASE = Path(__file__).resolve().parent
BRUTOS = BASE / "brutos"
SAIDA = BASE / "saida"
SAIDA.mkdir(exist_ok=True)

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
}
INCLUIR_EXTRAS_OUTRO = True
if INCLUIR_EXTRAS_OUTRO:
    CATEGORIAS.update({"3811400": "outro", "3821100": "outro"})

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


arquivos_estab = sorted(BRUTOS.glob("Estabelecimentos*.zip"))
arquivos_emp = sorted(BRUTOS.glob("Empresas*.zip"))
if len(arquivos_estab) != 10 or len(arquivos_emp) != 10:
    sys.exit(f"Esperava 10 Estabelecimentos e 10 Empresas, achei {len(arquivos_estab)} e {len(arquivos_emp)}")

desc = {l[0]: l[1] for l in ler_zip(BRUTOS / "Cnaes.zip")}
faltando = [c for c in CATEGORIAS if c not in desc]
if faltando:
    sys.exit(f"CNAE inexistente na tabela da Receita: {faltando}")
for c in sorted(CATEGORIAS):
    print(f"{c}  {CATEGORIAS[c]:<18} {desc[c]}")

candidatos = []
for z in arquivos_estab:
    for c in ler_zip(z):
        if c[19] != UF or c[20] != COD_MUN:
            continue
        if c[5].strip().lstrip("0") != "2":
            continue
        codigos = [c[11]] + [x for x in c[12].split(",") if x]
        cnae = next((x for x in codigos if x in CATEGORIAS), None)
        if not cnae:
            continue
        candidatos.append({
            "cnpj": c[0].zfill(8) + c[1].zfill(4) + c[2].zfill(2),
            "cnpj_basico": c[0].zfill(8),
            "nome_fantasia": c[4].strip(),
            "via": "principal" if cnae == c[11] else "secundaria",
            "cnae": cnae,
            "cnae_descricao": desc[cnae],
            "categoria": CATEGORIAS[cnae],
            "tipo_logradouro": c[13].strip(),
            "logradouro": c[14].strip(),
            "numero": c[15].strip(),
            "bairro": c[17].strip(),
            "cep": c[18].strip(),
            "uf": c[19],
        })
    print("ok:", z.name)

alvo = {l["cnpj_basico"] for l in candidatos}
empresas = {}
for z in arquivos_emp:
    for c in ler_zip(z):
        chave = c[0].zfill(8)
        if chave in alvo:
            empresas[chave] = (c[1].strip(), c[2].strip())
    print("ok:", z.name)

linhas = []
descartados = Counter()
for l in candidatos:
    razao, natureza = empresas.get(l["cnpj_basico"], ("", ""))
    pf = natureza in ("", NATUREZA_EMPRESARIO_INDIVIDUAL) or tem_cpf(razao) or tem_cpf(l["nome_fantasia"])
    if l["via"] == "secundaria" and not pf and not do_ramo(razao, l["nome_fantasia"]):
        descartados[l["categoria"]] += 1
        continue
    if pf or so_nome_do_dono(l["nome_fantasia"], razao):
        l["nome_fantasia"] = ""
    l["natureza_juridica"] = natureza
    l["pessoa_fisica"] = int(pf)
    linhas.append(l)

with open(SAIDA / "estabelecimentos_birigui.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=COLUNAS)
    w.writeheader()
    w.writerows(linhas)

print("\nMANTIDOS")
for cat, n in Counter(l["categoria"] for l in linhas).most_common():
    print(f"{n:4d}  {cat}")
print("por via:", dict(Counter(l["via"] for l in linhas)))
print("\nDESCARTADOS (empresa com CNAE secundario sem palavra do ramo)")
for cat, n in descartados.most_common():
    print(f"{n:4d}  {cat}")
print(f"\nTOTAL: {len(linhas)}  (candidatos: {len(candidatos)})")
print(f"pessoa fisica: {sum(l['pessoa_fisica'] for l in linhas)}")
print(f"com nome fantasia: {sum(bool(l['nome_fantasia']) for l in linhas)}")