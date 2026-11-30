import csv
import hashlib
import hmac
import json
import os
import re
import sys
from collections import Counter
from pathlib import Path

from shapely.geometry import Point, shape

BASE = Path(__file__).resolve().parent
SAIDA = BASE / "saida"
GEO = SAIDA / "estabelecimentos_geo.csv"
MANUAIS = BASE / "manuais.csv"
SETORES = BASE.parent / "f1-ibge" / "saida" / "setores_birigui.geojson"
DESTINO = SAIDA / "pontos_estrategicos.csv"
PENDENTES = SAIDA / "sem_geocodigo.csv"

COLUNAS = ["id_externo", "nome", "cnae", "categoria", "origem", "endereco", "lat", "lon",
           "precisao_geo", "cd_setor", "mei", "ativo"]
CATEGORIAS = {"borracharia", "lava_rapido", "pneus", "desmanche", "sucata_reciclagem", "cemiterio", "outro"}
NATUREZA_MEI = "2135"
LAT = (-21.45, -21.10)
LON = (-50.55, -50.20)
NOME_GENERICO = re.compile(
    r"^([A-Z]|\d+|UM|DOIS|TRES|QUATRO|CINCO|SEIS|SETE|OITO|NOVE|DEZ|ONZE|DOZE|TREZE|CATORZE|QUATORZE|QUINZE)$"
)


def ler(caminho):
    if not caminho.exists():
        return []
    with open(caminho, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def dentro(lat, lon):
    return LAT[0] <= float(lat) <= LAT[1] and LON[0] <= float(lon) <= LON[1]


def gerar_id(chave, texto):
    return hmac.new(chave, texto.encode("utf-8"), hashlib.sha256).hexdigest()


def carregar_setores():
    with open(SETORES, encoding="utf-8") as f:
        dados = json.load(f)
    return [(s["properties"]["cd_setor"], shape(s["geometry"])) for s in dados["features"]]


def setor_de(setores, lat, lon):
    ponto = Point(float(lon), float(lat))
    return next((cd for cd, poligono in setores if poligono.covers(ponto)), "")


def ativo_pelo_setor(cd_setor):
    return "true" if cd_setor else "false"


def ponto_cnpj(l, lat, lon, precisao, chave, setores):
    mei = l["natureza_juridica"] == NATUREZA_MEI
    cd_setor = setor_de(setores, lat, lon)
    return {
        "id_externo": gerar_id(chave, l["cnpj"]),
        "nome": l["cnae_descricao"] if mei else (l["nome_fantasia"] or l["cnae_descricao"]),
        "cnae": l["cnae"],
        "categoria": l["categoria"],
        "origem": "cnpj",
        "endereco": "" if mei else l["endereco"],
        "lat": "" if mei else f"{float(lat):.6f}",
        "lon": "" if mei else f"{float(lon):.6f}",
        "precisao_geo": precisao,
        "cd_setor": cd_setor,
        "mei": "true" if mei else "false",
        "ativo": ativo_pelo_setor(cd_setor),
    }


def ponto_manual(m, chave, setores):
    if m["categoria"] not in CATEGORIAS or not m["nome"].strip() or not dentro(m["lat"], m["lon"]):
        sys.exit(f"Linha manual inválida: {m}")
    cd_setor = setor_de(setores, m["lat"], m["lon"])
    return {
        "id_externo": gerar_id(chave, "manual:" + m["nome"].strip()),
        "nome": m["nome"].strip(),
        "cnae": m["cnae"].strip(),
        "categoria": m["categoria"],
        "origem": "manual",
        "endereco": m["endereco"].strip(),
        "lat": f"{float(m['lat']):.6f}",
        "lon": f"{float(m['lon']):.6f}",
        "precisao_geo": "manual",
        "cd_setor": cd_setor,
        "mei": "false",
        "ativo": ativo_pelo_setor(cd_setor),
    }


def gravar(caminho, colunas, linhas):
    with open(caminho, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=colunas, extrasaction="ignore")
        w.writeheader()
        w.writerows(linhas)


def main():
    chave = os.environ.get("F2_ID_SEGREDO", "").encode("utf-8")
    if len(chave) < 32:
        sys.exit("Defina F2_ID_SEGREDO (gere com: python -c \"import secrets;print(secrets.token_hex(32))\")")

    setores = carregar_setores()
    manuais = ler(MANUAIS)
    correcoes = {m["cnpj"].strip(): m for m in manuais if m["cnpj"].strip()}
    novos = [m for m in manuais if not m["cnpj"].strip()]

    pontos, pendentes = [], []
    for l in ler(GEO):
        m = correcoes.pop(l["cnpj"], None)
        lat, lon, precisao = (m["lat"], m["lon"], "manual") if m else (l["lat"], l["lon"], l["precisao_geo"])
        generico = precisao == "rua" and NOME_GENERICO.match(l["logradouro"].strip().upper())
        if not lat or not lon or not dentro(lat, lon) or generico:
            pendentes.append(l)
            continue
        pontos.append(ponto_cnpj(l, lat, lon, precisao, chave, setores))

    if correcoes:
        sys.exit(f"CNPJ em manuais.csv que não está nos estabelecimentos: {list(correcoes)}")

    pontos.extend(ponto_manual(m, chave, setores) for m in novos)

    gravar(DESTINO, COLUNAS, pontos)
    gravar(PENDENTES, ["categoria", "endereco"], pendentes)

    print(f"pontos: {len(pontos)}  sem geocodigo: {len(pendentes)}")
    print(f"mei (fora do mapa): {sum(p['mei'] == 'true' for p in pontos)}")
    print(f"sem setor (inativos): {sum(not p['cd_setor'] for p in pontos)}")
    for campo in ("categoria", "precisao_geo", "origem"):
        print(campo, dict(Counter(p[campo] for p in pontos)))


if __name__ == "__main__":
    main()
