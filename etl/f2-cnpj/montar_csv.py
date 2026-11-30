import csv, re, sys
from collections import Counter
from pathlib import Path

BASE = Path(__file__).resolve().parent
SAIDA = BASE / "saida"
GEO = SAIDA / "estabelecimentos_geo.csv"
MANUAIS = BASE / "manuais.csv"
DESTINO = SAIDA / "pontos_estrategicos.csv"
PENDENTES = SAIDA / "sem_geocodigo.csv"

COLUNAS = ["cnpj", "nome", "cnae", "categoria", "origem", "endereco", "lat", "lon", "precisao_geo", "ativo"]
CATEGORIAS = {"borracharia", "lava_rapido", "pneus", "desmanche", "sucata_reciclagem", "cemiterio", "outro"}
LAT = (-21.45, -21.10)
LON = (-50.55, -50.20)

NOME_GENERICO = re.compile(r"^([A-Z]|\d+|UM|DOIS|TRES|QUATRO|CINCO|SEIS|SETE|OITO|NOVE|DEZ|ONZE|DOZE|TREZE|CATORZE|QUATORZE|QUINZE)$")

def ler(caminho):
    if not caminho.exists():
        return []
    with open(caminho, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def dentro(lat, lon):
    return LAT[0] <= float(lat) <= LAT[1] and LON[0] <= float(lon) <= LON[1]


estabelecimentos = ler(GEO)
manuais = ler(MANUAIS)
correcoes = {m["cnpj"].strip(): m for m in manuais if m["cnpj"].strip()}
novos = [m for m in manuais if not m["cnpj"].strip()]

pontos, pendentes = [], []
for l in estabelecimentos:
    m = correcoes.pop(l["cnpj"], None)
    lat, lon, precisao = (m["lat"], m["lon"], "manual") if m else (l["lat"], l["lon"], l["precisao_geo"])
    generico = precisao == "rua" and NOME_GENERICO.match(l["logradouro"].strip().upper())
    if not lat or not lon or not dentro(lat, lon) or generico:
        pendentes.append(l)
        continue
    pontos.append({
        "cnpj": l["cnpj"],
        "nome": l["nome_fantasia"] or l["cnae_descricao"],
        "cnae": l["cnae"],
        "categoria": l["categoria"],
        "origem": "cnpj",
        "endereco": l["endereco"],
        "lat": f"{float(lat):.6f}",
        "lon": f"{float(lon):.6f}",
        "precisao_geo": precisao,
        "ativo": "true",
    })

if correcoes:
    sys.exit(f"CNPJ em manuais.csv que não está nos estabelecimentos: {list(correcoes)}")

for m in novos:
    if m["categoria"] not in CATEGORIAS or not m["nome"].strip() or not dentro(m["lat"], m["lon"]):
        sys.exit(f"Linha manual inválida: {m}")
    pontos.append({
        "cnpj": "",
        "nome": m["nome"].strip(),
        "cnae": m["cnae"].strip(),
        "categoria": m["categoria"],
        "origem": "manual",
        "endereco": m["endereco"].strip(),
        "lat": f"{float(m['lat']):.6f}",
        "lon": f"{float(m['lon']):.6f}",
        "precisao_geo": "manual",
        "ativo": "true",
    })

with open(DESTINO, "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=COLUNAS)
    w.writeheader()
    w.writerows(pontos)

with open(PENDENTES, "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["cnpj", "categoria", "endereco"], extrasaction="ignore")
    w.writeheader()
    w.writerows(pendentes)

print(f"pontos: {len(pontos)}  sem geocodigo: {len(pendentes)}")
for chave in ("categoria", "precisao_geo", "origem"):
    print(chave, dict(Counter(p[chave] for p in pontos)))
print("pendentes por categoria:", dict(Counter(p["categoria"] for p in pendentes)))