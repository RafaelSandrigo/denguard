import codecs
import csv
import re
import zipfile
from pathlib import Path

import pandas as pd
import pyogrio
import requests

COD_MUN = "3506508"
BASE = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios"
BRUTOS = Path("etl/f1-ibge/brutos")
SAIDA = Path("etl/f1-ibge/saida")
CRS_METRICO = "EPSG:31982"

ARQUIVOS = {
    "malha": f"{BASE}/malha_com_atributos/setores/gpkg/UF/SP/SP_setores_CD2022.gpkg",
    "dic_malha": f"{BASE}/malha_com_atributos/Dicionario_de_dados_malha_agregados.xlsx",
    "dic": f"{BASE}/dicionario_de_dados_agregados_por_setores_censitarios_20261113.xlsx",
    "basico": f"{BASE}/Agregados_por_Setor_csv/Agregados_por_setores_basico_BR_20260520.zip",
    "dom1": f"{BASE}/Agregados_por_Setor_csv/Agregados_por_setores_caracteristicas_domicilio1_BR_20261021.zip",
    "dom2": f"{BASE}/Agregados_por_Setor_csv/Agregados_por_setores_caracteristicas_domicilio2_BR_20250417.zip",
}

BASE_CNEFE = "https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV"

ARQUIVOS_CNEFE = {
    "cnefe": f"{BASE_CNEFE}/Municipio/35_SP/3506508_BIRIGUI.zip",
    "dic_cnefe": f"{BASE_CNEFE}/Dicionario_CNEFE_Censo_2022.xls",
}

NUMERICO = re.compile(r"^-?\d+([.,]\d+)?$")


def caminho_local(url, pasta=BRUTOS):
    return Path(pasta) / url.rsplit("/", 1)[-1]


def baixar_arquivo(url, destino, chunk=1 << 20, timeout=60):
    destino = Path(destino)
    if destino.exists() and destino.stat().st_size > 0:
        return destino, False
    destino.parent.mkdir(parents=True, exist_ok=True)
    try:
        with requests.get(url, stream=True, timeout=timeout) as r:
            r.raise_for_status()
            with open(destino, "wb") as f:
                for parte in r.iter_content(chunk_size=chunk):
                    f.write(parte)
    except BaseException:
        destino.unlink(missing_ok=True)
        raise
    return destino, True


def listar_pasta(url_pasta, timeout=60):
    r = requests.get(url_pasta.rstrip("/") + "/", timeout=timeout)
    r.raise_for_status()
    return sorted(set(h for h in re.findall(r'href="([^"?/][^"]*)"', r.text) if not h.startswith("http")))


def equivalente_mais_recente(url, timeout=60):
    pasta, nome = url.rsplit("/", 1)
    prefixo = re.sub(r"_?\d{8}(?=\.[^.]+$)", "", nome).rsplit(".", 1)[0]
    extensao = nome.rsplit(".", 1)[-1]
    candidatos = [n for n in listar_pasta(pasta, timeout) if n.startswith(prefixo) and n.endswith("." + extensao)]
    if not candidatos:
        return None
    return f"{pasta}/{max(candidatos, key=lambda n: re.findall(r'\d{8}', n) or [''])}"


def baixar_arquivos(arquivos=ARQUIVOS, pasta=BRUTOS):
    resultado = {}
    for chave, url in arquivos.items():
        url_usada = url
        try:
            caminho, baixou = baixar_arquivo(url, caminho_local(url, pasta))
        except requests.HTTPError as erro:
            if erro.response is None or erro.response.status_code != 404:
                raise
            url_usada = equivalente_mais_recente(url)
            if url_usada is None:
                raise
            caminho, baixou = baixar_arquivo(url_usada, caminho_local(url_usada, pasta))
        resultado[chave] = {
            "caminho": caminho,
            "url_pedida": url,
            "url_usada": url_usada,
            "trocou_nome": url_usada != url,
            "baixado_agora": baixou,
            "tamanho": caminho.stat().st_size,
        }
    return resultado


def info_malha(caminho):
    return pyogrio.read_info(str(caminho))


def coluna_municipio(campos):
    for nome in ("CD_MUN", "CD_MUNICIPIO", "COD_MUN", "CD_GEOCODM"):
        for campo in campos:
            if campo.upper() == nome:
                return campo
    raise KeyError(f"coluna de município não encontrada em {list(campos)}")


def ler_malha_birigui(caminho, cod_mun=COD_MUN, coluna_mun=None):
    if coluna_mun is None:
        coluna_mun = coluna_municipio(info_malha(caminho)["fields"])
    if not re.fullmatch(r"\d{7}", cod_mun):
        raise ValueError(cod_mun)
    gdf = pyogrio.read_dataframe(str(caminho), where=f"{coluna_mun} = '{cod_mun}'")
    texto = [c for c in gdf.columns if c.upper().startswith(("CD_", "NM_")) or c.upper() == "SITUACAO"]
    gdf[texto] = gdf[texto].astype("string")
    return gdf


def membro_csv(caminho_zip):
    with zipfile.ZipFile(caminho_zip) as z:
        nomes = [n for n in z.namelist() if n.lower().endswith(".csv")]
    if len(nomes) != 1:
        raise ValueError(f"{caminho_zip}: esperado 1 csv, achei {nomes}")
    return nomes[0]


def detectar_encoding(caminho_zip, membro=None, bloco=16 << 20):
    membro = membro or membro_csv(caminho_zip)
    ascii_puro = True
    utf8 = codecs.getincrementaldecoder("utf-8")()
    with zipfile.ZipFile(caminho_zip) as z, z.open(membro) as f:
        try:
            while parte := f.read(bloco):
                if ascii_puro and not parte.isascii():
                    ascii_puro = False
                utf8.decode(parte)
            utf8.decode(b"", final=True)
        except UnicodeDecodeError:
            return "latin-1"
    return "ascii" if ascii_puro else "utf-8"


def formato_csv(caminho_zip, amostra=1 << 16):
    membro = membro_csv(caminho_zip)
    with zipfile.ZipFile(caminho_zip) as z, z.open(membro) as f:
        bruto = f.read(amostra)
    encoding = detectar_encoding(caminho_zip, membro)
    texto = bruto.decode("latin-1" if encoding == "latin-1" else "utf-8", errors="replace")
    linhas = texto.splitlines()
    dialeto = csv.Sniffer().sniff(linhas[0], delimiters=";,\t|")
    terminador = "CRLF" if b"\r\n" in bruto else "LF"
    cabecalho = next(csv.reader([linhas[0]], delimiter=dialeto.delimiter))
    return {
        "membro": membro,
        "encoding": encoding,
        "separador": dialeto.delimiter,
        "aspas": dialeto.quotechar,
        "terminador": terminador,
        "colunas": cabecalho,
        "coluna_setor": cabecalho[0],
        "primeiras_linhas": linhas[:4],
    }


def ler_agregado_birigui(caminho_zip, cod_mun=COD_MUN, colunas=None, chunksize=50_000, formato=None):
    formato = formato or formato_csv(caminho_zip)
    coluna_setor = formato["coluna_setor"]
    usecols = None if colunas is None else [coluna_setor] + [c for c in colunas if c != coluna_setor]
    partes = []
    with zipfile.ZipFile(caminho_zip) as z, z.open(formato["membro"]) as f:
        leitor = pd.read_csv(
            f,
            sep=formato["separador"],
            encoding="latin-1" if formato["encoding"] == "latin-1" else "utf-8",
            dtype=str,
            keep_default_na=False,
            na_values=[],
            usecols=usecols,
            chunksize=chunksize,
        )
        for chunk in leitor:
            partes.append(chunk[chunk[coluna_setor].str.startswith(cod_mun)])
    return pd.concat(partes, ignore_index=True)


def ler_dicionario(caminho, aba):
    df = pd.read_excel(caminho, sheet_name=aba, dtype=str)
    df.columns = [str(c).strip() for c in df.columns]
    return df


def abas_dicionario(caminho):
    return pd.ExcelFile(caminho).sheet_names


def dicionario_agregados(caminho):
    partes = []
    for aba in abas_dicionario(caminho):
        df = ler_dicionario(caminho, aba)
        if "Variável" in df.columns and "Descrição" in df.columns:
            df = df.assign(aba=aba)
            partes.append(df)
    d = pd.concat(partes, ignore_index=True)
    d["Variável"] = d["Variável"].str.strip()
    return d


def dicionario_malha(caminho, aba="Setor"):
    df = ler_dicionario(caminho, aba)
    df.columns = ["variavel", "categoria", "descricao"][: len(df.columns)]
    df["variavel"] = df["variavel"].ffill()
    return df


def categorias_malha(caminho, variavel, aba="Setor"):
    df = dicionario_malha(caminho, aba)
    sel = df[(df["variavel"] == variavel) & df["categoria"].notna()]
    return dict(zip(sel["categoria"], sel["descricao"]))


def buscar_variaveis(dicionario, padrao, excluir=None):
    sel = dicionario[dicionario["Descrição"].str.contains(padrao, case=False, regex=True, na=False)]
    if excluir:
        sel = sel[~sel["Descrição"].str.contains(excluir, case=False, regex=True, na=False)]
    return sel


def linha_dicionario(dicionario, codigo):
    sel = dicionario[dicionario["Variável"].str.upper() == codigo.upper()]
    return sel


def arquivo_da_variavel(codigo, colunas_por_arquivo):
    return [nome for nome, colunas in colunas_por_arquivo.items() if codigo.upper() in {c.upper() for c in colunas}]


def comparar_codigos(codigos_a, codigos_b):
    a, b = pd.Series(codigos_a, dtype="string"), pd.Series(codigos_b, dtype="string")
    sa, sb = set(a.dropna()), set(b.dropna())
    return {
        "tamanhos_a": a.str.len().value_counts().to_dict(),
        "tamanhos_b": b.str.len().value_counts().to_dict(),
        "so_digitos_a": bool(a.str.fullmatch(r"\d+").all()),
        "so_digitos_b": bool(b.str.fullmatch(r"\d+").all()),
        "duplicados_a": int(a.duplicated().sum()),
        "duplicados_b": int(b.duplicated().sum()),
        "casados": len(sa & sb),
        "so_em_a": sorted(sa - sb),
        "so_em_b": sorted(sb - sa),
    }


def marcadores_nao_numericos(df, colunas):
    contagem = {}
    for c in colunas:
        valores = df[c].astype("string").fillna("<NA>")
        fora = valores[~valores.str.fullmatch(NUMERICO.pattern)]
        for v, n in fora.value_counts().items():
            contagem.setdefault(v, 0)
            contagem[v] += int(n)
    return contagem


def sigilo_por_coluna(df, colunas, coluna_setor):
    linhas = []
    for c in colunas:
        valores = df[c].astype("string").fillna("<NA>")
        fora = ~valores.str.fullmatch(NUMERICO.pattern)
        linhas.append({
            "variavel": c,
            "setores_afetados": int(fora.sum()),
            "marcadores": valores[fora].value_counts().to_dict(),
            "exemplos": df.loc[fora, coluna_setor].head(3).tolist(),
        })
    return pd.DataFrame(linhas)


def estilo_decimal(df, colunas):
    virgula = ponto = 0
    for c in colunas:
        v = df[c].astype("string")
        virgula += int(v.str.fullmatch(r"-?\d+,\d+").sum())
        ponto += int(v.str.fullmatch(r"-?\d+\.\d+").sum())
    return {"virgula": virgula, "ponto": ponto}


def area_km2_metrica(gdf, crs=CRS_METRICO):
    return gdf.to_crs(crs).area / 1e6


OVERPASS_URL = "https://overpass-api.de/api/interpreter"
USER_AGENT = "hackbrasil-f1-etl/1.0"
COD_DOMICILIOS = "V00001"
COD_DOMICILIOS_FALLBACK = "v0007"
COD_POPULACAO = "v0001"
COD_AGUA_REDE = "V00111"
COD_LIXO_NAO_COLETADO = ["V00399", "V00400", "V00401", "V00402"]
COD_LIXO_COLETADO = ["V00397", "V00398"]
PESOS_RISCO = {"componente_agua": 0.4, "componente_lixo": 0.4, "componente_densidade": 0.2}
COLUNAS_SAIDA = [
    "cd_setor", "rotulo", "bairro", "domicilios", "populacao", "area_km2",
    "pct_agua_inadequada", "pct_lixo_sem_coleta", "densidade_hab_km2", "risco_estrutural",
]


def para_numero(serie):
    texto = pd.Series(serie, dtype="string").str.strip().str.replace(",", ".", regex=False)
    return pd.to_numeric(texto.where(texto.str.fullmatch(NUMERICO.pattern)), errors="coerce")


def setores_urbanos(gdf):
    return gdf[gdf["SITUACAO"] == "Urbana"].sort_values("CD_SETOR").reset_index(drop=True)


def montar_base(malha, basico, dom1, dom2, col_basico="CD_SETOR", col_dom="setor"):
    base = malha[["CD_SETOR", "SITUACAO", "CD_TIPO", "NM_NU", "AREA_KM2", "geometry"]].copy()
    base["CD_SETOR"] = base["CD_SETOR"].astype("string")
    b = basico[[col_basico, COD_DOMICILIOS_FALLBACK, COD_POPULACAO]].rename(columns={col_basico: "CD_SETOR"})
    d1 = dom1[[col_dom, COD_DOMICILIOS]].rename(columns={col_dom: "CD_SETOR"})
    d2 = dom2[[col_dom, COD_AGUA_REDE] + COD_LIXO_NAO_COLETADO + COD_LIXO_COLETADO].rename(columns={col_dom: "CD_SETOR"})
    for df in (b, d1, d2):
        df["CD_SETOR"] = df["CD_SETOR"].astype("string")
    return base.merge(b, on="CD_SETOR", how="left", validate="1:1").merge(d1, on="CD_SETOR", how="left", validate="1:1").merge(d2, on="CD_SETOR", how="left", validate="1:1")


def calcular_domicilios(base):
    principal = para_numero(base[COD_DOMICILIOS])
    reserva = para_numero(base[COD_DOMICILIOS_FALLBACK])
    origem = pd.Series("V00001", index=base.index).where(principal.notna(), "v0007")
    return principal.fillna(reserva), origem


def calcular_pct_agua(domicilios, rede):
    rede = para_numero(rede)
    pct = (domicilios - rede).clip(lower=0) / domicilios
    pct = pct.where(rede.notna())
    return pct.mask(domicilios == 0, 0.0)


def calcular_pct_lixo(domicilios, nao_coletado, coletado):
    nc = nao_coletado.apply(para_numero)
    co = coletado.apply(para_numero)
    tem_nc = nc.notna().any(axis=1)
    via_soma = nc.fillna(0).sum(axis=1) / domicilios
    via_sub = (domicilios - co.sum(axis=1, min_count=co.shape[1])) / domicilios
    pct = via_soma.where(tem_nc, via_sub)
    metodo = pd.Series("soma_nao_coletado", index=domicilios.index).where(tem_nc, "subtracao_coletado")
    metodo = metodo.mask(~tem_nc & via_sub.isna(), "mediana")
    pct = pct.mask(domicilios == 0, 0.0)
    metodo = metodo.mask(domicilios == 0, "domicilios_zero")
    return pct, metodo


def preencher_mediana(serie):
    mediana = serie.median()
    faltantes = serie.isna()
    return serie.fillna(mediana), int(faltantes.sum()), float(mediana)


def limitar_0_1(serie):
    return serie.clip(lower=0.0, upper=1.0)


def rank_pct(serie):
    n = serie.notna().sum()
    if n < 2:
        return pd.Series(0.0, index=serie.index)
    return (serie.rank(method="average") - 1) / (n - 1)


def componentes_risco(df):
    return pd.DataFrame({
        "componente_agua": df["pct_agua_inadequada"].astype(float),
        "componente_lixo": df["pct_lixo_sem_coleta"].astype(float),
        "componente_densidade": rank_pct(df["densidade_hab_km2"].astype(float)),
    }, index=df.index)


def normalizar_min_max(serie):
    minimo, maximo = serie.min(), serie.max()
    if maximo == minimo:
        return pd.Series(0.0, index=serie.index)
    return (serie - minimo) / (maximo - minimo)


def risco_estrutural(df, pesos=PESOS_RISCO, casas=4):
    comp = componentes_risco(df)
    bruto = sum(peso * comp[col] for col, peso in pesos.items())
    return normalizar_min_max(bruto).round(casas)


def bbox_4326(gdf):
    minx, miny, maxx, maxy = gdf.to_crs("EPSG:4326").total_bounds
    return float(miny), float(minx), float(maxy), float(maxx)


def consulta_overpass_bairros(bbox):
    s, w, n, e = bbox
    return f'[out:json][timeout:90];(nwr["place"~"^(neighbourhood|suburb)$"]({s:.6f},{w:.6f},{n:.6f},{e:.6f}););out geom;'


def baixar_osm_bairros(bbox, destino, tentativas=2, timeout=120, url=OVERPASS_URL):
    destino = Path(destino)
    if destino.exists() and destino.stat().st_size > 0:
        return destino, False, []
    erros = []
    for _ in range(tentativas):
        try:
            r = requests.post(url, data={"data": consulta_overpass_bairros(bbox)}, headers={"User-Agent": USER_AGENT}, timeout=timeout)
            r.raise_for_status()
            dados = r.json()
            if "elements" not in dados:
                raise ValueError("resposta sem 'elements'")
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_text(r.text, encoding="utf-8")
            return destino, True, erros
        except (requests.RequestException, ValueError) as erro:
            erros.append(repr(erro))
    return None, False, erros


def _linha(geometria):
    from shapely.geometry import LineString

    pontos = [(p["lon"], p["lat"]) for p in geometria if p]
    return LineString(pontos) if len(pontos) >= 2 else None


def _poligono_de_linhas(linhas):
    from shapely.ops import polygonize, unary_union

    linhas = [l for l in linhas if l is not None]
    if not linhas:
        return None
    partes = list(polygonize(unary_union(linhas)))
    return unary_union(partes) if partes else None


def osm_para_gdf(caminho_json):
    import json

    import geopandas as gpd
    from shapely.geometry import Point

    dados = json.loads(Path(caminho_json).read_text(encoding="utf-8"))
    registros = []
    for el in dados.get("elements", []):
        tags = el.get("tags", {})
        nome = tags.get("name")
        if not nome:
            continue
        geom = None
        if el["type"] == "node":
            geom = Point(el["lon"], el["lat"])
        elif el["type"] == "way":
            linha = _linha(el.get("geometry", []))
            if linha is not None and linha.is_ring:
                geom = _poligono_de_linhas([linha])
            elif "center" in el:
                geom = Point(el["center"]["lon"], el["center"]["lat"])
        elif el["type"] == "relation":
            membros = [m for m in el.get("members", []) if m.get("type") == "way" and m.get("geometry")]
            externo = _poligono_de_linhas([_linha(m["geometry"]) for m in membros if m.get("role") in ("outer", "")])
            interno = _poligono_de_linhas([_linha(m["geometry"]) for m in membros if m.get("role") == "inner"])
            if externo is not None:
                geom = externo.difference(interno) if interno is not None else externo
        if geom is None or geom.is_empty:
            continue
        registros.append({"osm_id": f"{el['type']}/{el['id']}", "nome": nome.strip(), "place": tags.get("place"), "geometry": geom})
    if not registros:
        return gpd.GeoDataFrame(columns=["osm_id", "nome", "place", "geometry"], geometry="geometry", crs="EPSG:4326")
    return gpd.GeoDataFrame(registros, geometry="geometry", crs="EPSG:4326")


def atribuir_bairros(setores, osm, crs=CRS_METRICO, raio_m=400):
    import geopandas as gpd

    pontos = gpd.GeoDataFrame({"CD_SETOR": setores["CD_SETOR"].values}, geometry=setores.to_crs(crs).representative_point().values, crs=crs)
    nome = pd.Series(pd.NA, index=pontos.index, dtype="string")
    nivel = pd.Series(pd.NA, index=pontos.index, dtype="string")
    if osm is not None and len(osm):
        o = osm.to_crs(crs)
        poligonos = o[o.geom_type.isin(["Polygon", "MultiPolygon"])].copy()
        nos = o[o.geom_type == "Point"].copy()
        if len(poligonos):
            poligonos["area"] = poligonos.area
            dentro = gpd.sjoin(pontos, poligonos[["nome", "area", "geometry"]], how="inner", predicate="within")
            dentro = dentro.sort_values(["area", "nome"]).groupby(level=0).first()
            nome.loc[dentro.index] = dentro["nome"].astype("string")
            nivel.loc[dentro.index] = "a"
        restantes = pontos[nome.isna()]
        if len(nos) and len(restantes):
            perto = gpd.sjoin_nearest(restantes, nos[["nome", "geometry"]], how="inner", max_distance=raio_m, distance_col="dist_m")
            perto = perto.sort_values(["dist_m", "nome"]).groupby(level=0).first()
            nome.loc[perto.index] = perto["nome"].astype("string")
            nivel.loc[perto.index] = "b"
    return nome.values, nivel.values


def nome_base(cd_setor, bairro_osm, nm_nu):
    nome = pd.Series(bairro_osm, dtype="string")
    nivel = pd.Series(pd.NA, index=nome.index, dtype="string").mask(nome.notna(), "osm")
    nu = pd.Series(nm_nu, dtype="string").str.strip().replace("", pd.NA)
    usa_nu = nome.isna() & nu.notna()
    nome = nome.mask(usa_nu, nu)
    nivel = nivel.mask(usa_nu, "c")
    sintetico = "Setor " + pd.Series(cd_setor, dtype="string").str[-4:]
    usa_sint = nome.isna()
    nome = nome.mask(usa_sint, sintetico)
    nivel = nivel.mask(usa_sint, "d")
    return nome, nivel


def rotulos_unicos(cd_setor, nomes):
    df = pd.DataFrame({"cd": pd.Series(cd_setor, dtype="string").values, "nome": pd.Series(nomes, dtype="string").values})
    ordem = df.sort_values("cd")
    contagem = ordem.groupby("nome")["nome"].transform("size")
    seq = ordem.groupby("nome").cumcount() + 1
    ordem["rotulo"] = ordem["nome"].where(contagem == 1, ordem["nome"] + " " + seq.astype(str))
    rotulo = ordem["rotulo"].reindex(df.index)
    assert rotulo.notna().all() and (rotulo.str.strip() != "").all()
    assert rotulo.is_unique, rotulo[rotulo.duplicated(keep=False)].tolist()
    return rotulo.values


def para_multipolygon(geoserie):
    from shapely.geometry import MultiPolygon, Polygon

    def converter(g):
        if isinstance(g, Polygon):
            return MultiPolygon([g])
        if isinstance(g, MultiPolygon):
            return g
        partes = [p for p in getattr(g, "geoms", []) if isinstance(p, Polygon)]
        return MultiPolygon(partes)

    return geoserie.apply(converter)


def exportar_geojson(gdf, destino, precisao=6):
    destino = Path(destino)
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.unlink(missing_ok=True)
    pyogrio.write_dataframe(gdf, str(destino), driver="GeoJSON", layer_options={"COORDINATE_PRECISION": str(precisao), "RFC7946": "NO", "WRITE_NAME": "NO"})
    return destino


def validar_saida(caminho, n_esperado, max_sinteticos=0.10):
    import json

    dados = json.loads(Path(caminho).read_text(encoding="utf-8"))
    feats = dados["features"]
    assert len(feats) == n_esperado, len(feats)
    props = pd.DataFrame([f["properties"] for f in feats])
    assert list(props.columns) == COLUNAS_SAIDA, list(props.columns)
    assert props["cd_setor"].map(lambda v: isinstance(v, str) and len(v) == 15 and v.isdigit()).all()
    assert props["cd_setor"].is_unique
    for col in ("domicilios", "populacao"):
        assert props[col].map(lambda v: isinstance(v, int) and not isinstance(v, bool)).all(), col
    assert (props["area_km2"] > 0).all()
    for col in ("pct_agua_inadequada", "pct_lixo_sem_coleta", "risco_estrutural"):
        assert props[col].between(0, 1).all(), col
    assert props["rotulo"].map(lambda v: isinstance(v, str) and v.strip() != "").all()
    assert props["rotulo"].is_unique
    assert props.drop(columns="bairro").notna().all().all(), props.drop(columns="bairro").isna().sum().to_dict()
    gdf = pyogrio.read_dataframe(str(caminho))
    assert (gdf.geom_type == "MultiPolygon").all(), gdf.geom_type.value_counts().to_dict()
    assert gdf.geometry.is_valid.all() and not gdf.geometry.is_empty.any()
    assert all(f["geometry"]["type"] == "MultiPolygon" for f in feats)
    decimais = max(len(str(c).split(".")[-1]) for c in _coordenadas(feats[0]["geometry"]["coordinates"]))
    assert decimais <= 6, decimais
    fracao = fracao_rotulos_sinteticos(props["rotulo"])
    assert fracao <= max_sinteticos, f"{fracao:.1%} dos rótulos no formato 'Setor NNNN' (limite {max_sinteticos:.0%})"
    return props, gdf


def _coordenadas(c):
    if isinstance(c, (int, float)):
        yield c
    else:
        for x in c:
            yield from _coordenadas(x)


COLUNAS_CNEFE = ["COD_SETOR", "DSC_LOCALIDADE", "NOM_TIPO_SEGLOGR", "NOM_TITULO_SEGLOGR", "NOM_SEGLOGR", "COD_ESPECIE", "LATITUDE", "LONGITUDE"]
ESPECIE_DOMICILIO_PARTICULAR = "1"
PARTICULAS = {"de", "da", "do", "das", "dos", "e", "d"}
PADRAO_SETOR_SINTETICO = r"^Setor \d{4}(?:\s|$)"
ROMANOS = re.compile(r"^(?:i{1,3}|iv|vi{0,3}|ix|xi{0,3})$")


def ler_cnefe(caminho_zip, colunas=COLUNAS_CNEFE):
    membro = membro_csv(caminho_zip)
    with zipfile.ZipFile(caminho_zip) as z, z.open(membro) as f:
        df = pd.read_csv(f, sep=";", dtype=str, keep_default_na=False, na_values=[], usecols=colunas, encoding="latin-1")
    df["cd_setor_cnefe"] = df["COD_SETOR"].str.replace(r"\D", "", regex=True)
    return df


def normalizar_texto(serie):
    return pd.Series(serie, dtype="string").str.replace(r"\s+", " ", regex=True).str.strip().replace("", pd.NA)


def titulo_pt(texto):
    if texto is None or pd.isna(texto):
        return pd.NA
    palavras = str(texto).lower().split()
    def palavra(i, w):
        if i > 0 and w in PARTICULAS:
            return w
        if i > 0 and ROMANOS.fullmatch(w):
            return w.upper()
        return w[:1].upper() + w[1:]

    return " ".join(palavra(i, w) for i, w in enumerate(palavras)) or pd.NA


def normalizar_nome(serie):
    return normalizar_texto(serie).map(titulo_pt, na_action="ignore").astype("string")


def logradouro_completo(df):
    partes = df[["NOM_TIPO_SEGLOGR", "NOM_TITULO_SEGLOGR", "NOM_SEGLOGR"]].fillna("")
    return normalizar_nome(partes.agg(" ".join, axis=1))


def atribuir_setor_cnefe(cnefe, malha, crs_origem="EPSG:4674"):
    import geopandas as gpd

    codigos = set(malha["CD_SETOR"].astype(str))
    df = cnefe.copy()
    casa = df["cd_setor_cnefe"].isin(codigos)
    df["cd_setor"] = df["cd_setor_cnefe"].where(casa).astype("string")
    df["origem_setor"] = pd.Series(pd.NA, index=df.index, dtype="string").mask(casa, "codigo")
    orfaos = df[~casa]
    if len(orfaos):
        lat = pd.to_numeric(orfaos["LATITUDE"], errors="coerce")
        lon = pd.to_numeric(orfaos["LONGITUDE"], errors="coerce")
        validos = lat.notna() & lon.notna()
        pontos = gpd.GeoDataFrame(index=orfaos.index[validos], geometry=gpd.points_from_xy(lon[validos], lat[validos]), crs=crs_origem)
        poligonos = malha[["CD_SETOR", "geometry"]].to_crs(crs_origem)
        dentro = gpd.sjoin(pontos, poligonos, how="inner", predicate="within")
        dentro = dentro[~dentro.index.duplicated(keep="first")]
        df.loc[dentro.index, "cd_setor"] = dentro["CD_SETOR"].astype(str).values
        df.loc[dentro.index, "origem_setor"] = "coordenada"
    return df


def mais_frequente(serie):
    v = serie.dropna()
    if v.empty:
        return pd.NA
    contagem = v.value_counts()
    topo = contagem[contagem == contagem.max()].index
    return sorted(topo)[0]


def resumo_cnefe_por_setor(cnefe):
    df = cnefe[cnefe["cd_setor"].notna()].copy()
    df["localidade"] = normalizar_nome(df["DSC_LOCALIDADE"])
    df["logradouro"] = logradouro_completo(df)
    tem_dp = df.groupby("cd_setor")["COD_ESPECIE"].transform(lambda e: (e == ESPECIE_DOMICILIO_PARTICULAR).any())
    usar = df[~tem_dp | (df["COD_ESPECIE"] == ESPECIE_DOMICILIO_PARTICULAR)]
    g = usar.groupby("cd_setor")
    resumo = pd.DataFrame({
        "cnefe_localidade": g["localidade"].agg(mais_frequente),
        "cnefe_logradouro": g["logradouro"].agg(mais_frequente),
        "cnefe_enderecos": g.size(),
        "cnefe_so_dp": g["COD_ESPECIE"].agg(lambda e: bool((e == ESPECIE_DOMICILIO_PARTICULAR).all())),
        "cnefe_origem_setor": g["origem_setor"].agg(lambda o: "+".join(sorted(set(o.dropna())))),
    })
    resumo.index.name = "cd_setor"
    return resumo.reset_index()


def nome_e_origem(localidade, logradouro, bairro_osm, nm_nu, cd_setor):
    loc = pd.Series(localidade, dtype="string")
    rua = pd.Series(logradouro, dtype="string")
    osm = pd.Series(bairro_osm, dtype="string")
    nu = normalizar_texto(nm_nu)
    sint = "Setor " + pd.Series(cd_setor, dtype="string").str[-4:]
    candidatos = [("cnefe_localidade", loc), ("cnefe_logradouro", rua), ("osm", osm), ("nm_nu", nu), ("codigo", sint)]
    nome = pd.Series(pd.NA, index=loc.index, dtype="string")
    origem = pd.Series(pd.NA, index=loc.index, dtype="string")
    for rotulo, serie in candidatos:
        usar = nome.isna() & serie.notna()
        nome = nome.mask(usar, serie)
        origem = origem.mask(usar, rotulo)
    return nome, origem


def desambiguar_rotulos(cd_setor, nomes, logradouros):
    df = pd.DataFrame({
        "cd": pd.Series(cd_setor, dtype="string").values,
        "nome": pd.Series(nomes, dtype="string").values,
        "rua": pd.Series(logradouros, dtype="string").values,
    })
    repetido = df["nome"].duplicated(keep=False)
    com_rua = repetido & df["rua"].notna() & (df["rua"] != df["nome"])
    df["rotulo"] = df["nome"].mask(com_rua, df["nome"] + " · " + df["rua"])
    df["nivel_desambiguacao"] = pd.Series("nenhum", index=df.index).mask(com_rua, "logradouro")
    ordem = df.sort_values("cd")
    contagem = ordem.groupby("rotulo")["rotulo"].transform("size")
    seq = ordem.groupby("rotulo").cumcount() + 1
    sufixo = contagem > 1
    ordem.loc[sufixo, "rotulo"] = ordem.loc[sufixo, "rotulo"] + " " + seq[sufixo].astype(str)
    ordem.loc[sufixo, "nivel_desambiguacao"] = "sufixo"
    ordem = ordem.reindex(df.index)
    assert ordem["rotulo"].notna().all() and (ordem["rotulo"].str.strip() != "").all()
    assert ordem["rotulo"].is_unique, ordem.loc[ordem["rotulo"].duplicated(keep=False), "rotulo"].tolist()
    return ordem["rotulo"].values, ordem["nivel_desambiguacao"].values


def fracao_rotulos_sinteticos(rotulos):
    r = pd.Series(rotulos, dtype="string")
    return float(r.str.contains(PADRAO_SETOR_SINTETICO, regex=True).mean())
