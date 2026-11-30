import csv, json, re, time, unicodedata
from collections import Counter
from pathlib import Path
import requests

BASE = Path(__file__).resolve().parent
SAIDA = BASE / "saida"
ENTRADA = SAIDA / "estabelecimentos_birigui.csv"
DESTINO = SAIDA / "estabelecimentos_geo.csv"
CACHE = SAIDA / "geocode_cache.json"
URL = "https://nominatim.openstreetmap.org/search"
LOCAL = {"city": "Birigui", "state": "São Paulo", "country": "Brasil"}
CEPS_GENERICOS = {"16209899"}

SESSAO = requests.Session()
SESSAO.headers["User-Agent"] = "Denguard/1.0 (Hack Brasil 2026; https://github.com/RafaelSandrigo/denguard)"

TIPOS = {
    "R": "Rua", "RUA": "Rua", "AV": "Avenida", "AVENIDA": "Avenida", "AL": "Alameda", "ALAMEDA": "Alameda",
    "TV": "Travessa", "TRAVESSA": "Travessa", "PC": "Praça", "PCA": "Praça", "PRACA": "Praça",
    "ROD": "Rodovia", "RODOVIA": "Rodovia", "EST": "Estrada", "ESTRADA": "Estrada", "VIA": "Via",
}
ABREVIACOES = {
    "DR": "DOUTOR", "PROF": "PROFESSOR", "PROFA": "PROFESSORA", "CAP": "CAPITAO", "CEL": "CORONEL",
    "STO": "SANTO", "STA": "SANTA", "PE": "PADRE", "ENG": "ENGENHEIRO", "VER": "VEREADOR",
    "PRES": "PRESIDENTE", "GAL": "GENERAL", "MAL": "MARECHAL",
}

cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}


def ascii_maiusculo(texto):
    return unicodedata.normalize("NFKD", str(texto)).encode("ascii", "ignore").decode().upper().strip()


def salvar_cache():
    CACHE.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")


def consultar(params):
    chave = json.dumps(params, sort_keys=True, ensure_ascii=False)
    if chave not in cache:
        r = SESSAO.get(URL, params={**params, "format": "jsonv2", "addressdetails": 1, "limit": 5,
                                    "countrycodes": "br"}, timeout=30)
        r.raise_for_status()
        cache[chave] = r.json()
        salvar_cache()
        time.sleep(1.1)
    for item in cache[chave]:
        endereco = item.get("address", {})
        if any(ascii_maiusculo(endereco.get(k, "")) == "BIRIGUI" for k in ("city", "town", "village", "municipality")):
            return item
    return None


def tipo_logradouro(l):
    tipo = ascii_maiusculo(l["tipo_logradouro"]).strip(". ")
    return TIPOS.get(tipo, tipo.title())


def nome_rua(l):
    nome = re.sub(r"\s+-\s+.*$", "", ascii_maiusculo(l["logradouro"]))
    nome = re.sub(r"\(.*?\)", "", nome)
    nome = " ".join(ABREVIACOES.get(p.rstrip("."), p.rstrip(".")) for p in nome.split())
    return f"{tipo_logradouro(l)} {nome.title()}".strip()


def numero(l):
    m = re.match(r"\d+", l["numero"].strip())
    if not m or int(m.group()) == 0 or tipo_logradouro(l) == "Rodovia":
        return ""
    return str(int(m.group()))


def cep_util(l):
    cep = re.sub(r"\D", "", l["cep"])
    if len(cep) != 8 or cep.endswith("000") or cep in CEPS_GENERICOS:
        return ""
    return f"{cep[:5]}-{cep[5:]}"


def geocodificar(l):
    rua = nome_rua(l)
    num = numero(l)
    cep = cep_util(l)
    tentativas = []
    if num:
        tentativas.append(("endereco", {**LOCAL, "street": f"{num} {rua}"}))
    if l["logradouro"]:
        tentativas.append(("rua", {**LOCAL, "street": rua}))
    if cep:
        tentativas.append(("cep", {"postalcode": cep, "country": "Brasil"}))
    for precisao, params in tentativas:
        item = consultar(params)
        if item:
            if precisao == "endereco" and "house_number" not in item.get("address", {}):
                precisao = "rua"
            return item["lat"], item["lon"], precisao
    return "", "", ""


def formatar_endereco(l):
    cep = re.sub(r"\D", "", l["cep"])
    partes = [f"{nome_rua(l)}, {numero(l) or 'S/N'}", l["bairro"].title(), "Birigui-SP"]
    if len(cep) == 8:
        partes.append(f"{cep[:5]}-{cep[5:]}")
    return " - ".join(p for p in partes if p)

def main():
    with open(ENTRADA, encoding="utf-8", newline="") as f:
        linhas = list(csv.DictReader(f))

    contagem = Counter()
    try:
        for i, l in enumerate(linhas, 1):
            l["lat"], l["lon"], l["precisao_geo"] = geocodificar(l)
            l["endereco"] = formatar_endereco(l)
            contagem[l["precisao_geo"] or "sem_geocodigo"] += 1
            print(f"{i}/{len(linhas)} {l['precisao_geo'] or '-':<9} {l['endereco']}")
    finally:
        salvar_cache()

    with open(DESTINO, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(linhas[0].keys()))
        w.writeheader()
        w.writerows(linhas)

    print()
    for k, n in contagem.most_common():
        print(f"{n:4d}  {k}")


if __name__ == "__main__":
    main()
