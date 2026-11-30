import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import geopandas as gpd
import matplotlib.pyplot as plt
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))

import setores as s

pd.set_option("display.width", 250)
pd.set_option("display.max_columns", 30)

GEOJSON = s.SAIDA / "setores_birigui.geojson"
MAPA = s.SAIDA / "mapa_risco.png"
METRICAS = s.SAIDA / "metricas_etapa3.json"
SEMENTE_EXEMPLOS = 2026
OSM_JSON = s.BRUTOS / "osm_bairros.json"
N_URBANOS = 269


def carregar_fontes():
    caminhos = {k: v["caminho"] for k, v in s.baixar_arquivos().items()}
    malha = s.ler_malha_birigui(caminhos["malha"])
    formatos = {k: s.formato_csv(caminhos[k]) for k in ("basico", "dom1", "dom2")}
    basico = s.ler_agregado_birigui(caminhos["basico"], colunas=[s.COD_DOMICILIOS_FALLBACK, s.COD_POPULACAO], formato=formatos["basico"])
    dom1 = s.ler_agregado_birigui(caminhos["dom1"], colunas=[s.COD_DOMICILIOS], formato=formatos["dom1"])
    dom2 = s.ler_agregado_birigui(caminhos["dom2"], colunas=[s.COD_AGUA_REDE] + s.COD_LIXO_NAO_COLETADO + s.COD_LIXO_COLETADO, formato=formatos["dom2"])
    return malha, basico, dom1, dom2


def calcular(base):
    m = {}
    dom, origem_dom = s.calcular_domicilios(base)
    base["domicilios"] = dom
    m["domicilios_de_v0007"] = base.loc[origem_dom == "v0007", "CD_SETOR"].tolist()
    base["populacao"] = s.para_numero(base[s.COD_POPULACAO])
    base["area_km2"] = base["AREA_KM2"].astype(float)
    agua = s.limitar_0_1(s.calcular_pct_agua(dom, base[s.COD_AGUA_REDE]))
    lixo, metodo_lixo = s.calcular_pct_lixo(dom, base[s.COD_LIXO_NAO_COLETADO], base[s.COD_LIXO_COLETADO])
    lixo = s.limitar_0_1(lixo)
    m["metodo_lixo"] = metodo_lixo.value_counts().to_dict()
    m["setores_mediana"] = {}
    m["mediana_usada"] = {}
    for col, serie in (("pct_agua_inadequada", agua), ("pct_lixo_sem_coleta", lixo)):
        m["setores_mediana"][col] = base.loc[serie.isna(), "CD_SETOR"].tolist()
        preenchida, _, mediana = s.preencher_mediana(serie)
        base[col] = s.limitar_0_1(preenchida)
        m["mediana_usada"][col] = mediana
    base["densidade_hab_km2"] = base["populacao"] / base["area_km2"]
    base["risco_estrutural"] = s.risco_estrutural(base)
    return base, m


def rotular(base, malha, m):
    osm_caminho, baixou, erros = s.baixar_osm_bairros(s.bbox_4326(base), OSM_JSON)
    m["osm"] = {"arquivo": str(OSM_JSON), "baixado_agora": baixou, "erros": erros, "disponivel": osm_caminho is not None}
    osm = s.osm_para_gdf(osm_caminho) if osm_caminho is not None else None
    m["osm"]["elementos_com_nome"] = 0 if osm is None else int(len(osm))
    bairro_osm, nivel_osm = s.atribuir_bairros(base, osm)
    base["bairro_osm"] = pd.Series(bairro_osm, index=base.index, dtype="string")

    caminhos = {k: v["caminho"] for k, v in s.baixar_arquivos(s.ARQUIVOS_CNEFE).items()}
    cnefe = s.atribuir_setor_cnefe(s.ler_cnefe(caminhos["cnefe"]), malha)
    m["cnefe"] = {
        "enderecos": int(len(cnefe)),
        "tamanhos_cod_setor": cnefe["COD_SETOR"].str.len().value_counts().to_dict(),
        "sufixos_cod_setor": cnefe["COD_SETOR"].str[15:].value_counts().to_dict(),
        "enderecos_por_origem": cnefe["origem_setor"].fillna("sem_setor").value_counts().to_dict(),
        "codigos_cnefe_fora_da_malha": sorted(set(cnefe["cd_setor_cnefe"]) - set(malha["CD_SETOR"])),
    }
    resumo = s.resumo_cnefe_por_setor(cnefe)
    base = base.merge(resumo, left_on="CD_SETOR", right_on="cd_setor", how="left", validate="1:1").drop(columns="cd_setor")
    m["cnefe"]["urbanos_com_enderecos"] = int(base["cnefe_enderecos"].notna().sum())
    m["cnefe"]["urbanos_por_origem_setor"] = base["cnefe_origem_setor"].fillna("sem_enderecos").value_counts().to_dict()
    m["cnefe"]["urbanos_sem_dp_usando_todos"] = base.loc[base["cnefe_so_dp"].eq(False), "CD_SETOR"].tolist()

    nome, origem = s.nome_e_origem(base["cnefe_localidade"], base["cnefe_logradouro"], base["bairro_osm"], base["NM_NU"], base["CD_SETOR"])
    base["origem_rotulo"] = origem
    rotulo, nivel = s.desambiguar_rotulos(base["CD_SETOR"], nome, base["cnefe_logradouro"])
    base["rotulo"] = rotulo
    base["desambiguacao"] = nivel
    base["bairro"] = base["cnefe_localidade"].fillna(base["bairro_osm"])
    base["origem_bairro"] = pd.Series("nulo", index=base.index).mask(base["bairro_osm"].notna(), "osm").mask(base["cnefe_localidade"].notna(), "cnefe_localidade")
    m["origem_rotulo"] = {k: int(origem.eq(k).sum()) for k in ("cnefe_localidade", "cnefe_logradouro", "osm", "nm_nu", "codigo")}
    m["desambiguacao"] = pd.Series(nivel).value_counts().to_dict()
    m["origem_bairro"] = base["origem_bairro"].value_counts().to_dict()
    m["fracao_setor_nnnn"] = s.fracao_rotulos_sinteticos(base["rotulo"])
    m["setores_fallback"] = base.loc[base["cnefe_enderecos"].isna(), ["CD_SETOR", "origem_rotulo", "rotulo"]].to_dict("records")
    return base


def montar_saida(base):
    out = base.rename(columns={"CD_SETOR": "cd_setor"})
    out["domicilios"] = out["domicilios"].round().astype("int64")
    out["populacao"] = out["populacao"].round().astype("int64")
    out["bairro"] = out["bairro"].astype(object).where(out["bairro"].notna(), None)
    out["rotulo"] = out["rotulo"].astype(str)
    out["cd_setor"] = out["cd_setor"].astype(str)
    gdf = gpd.GeoDataFrame(out[s.COLUNAS_SAIDA], geometry=s.para_multipolygon(out.geometry.to_crs("EPSG:4326")), crs="EPSG:4326")
    return gdf


def desenhar_mapa(gdf, destino, top=10):
    metrico = gdf.to_crs(s.CRS_METRICO)
    ordem = metrico.sort_values(["risco_estrutural", "cd_setor"], ascending=[False, True]).head(top)
    fig, (ax, ax_leg) = plt.subplots(1, 2, figsize=(14, 10), gridspec_kw={"width_ratios": [3, 1]})
    metrico.plot(column="risco_estrutural", cmap="YlOrRd", vmin=0, vmax=1, linewidth=0.2, edgecolor="#555555", ax=ax, legend=True, legend_kwds={"label": "risco_estrutural", "shrink": 0.6})
    linhas = []
    for i, (_, r) in enumerate(ordem.iterrows(), start=1):
        p = r.geometry.representative_point()
        ax.annotate(str(i), (p.x, p.y), ha="center", va="center", fontsize=8, fontweight="bold", color="black", bbox={"boxstyle": "circle,pad=0.2", "fc": "white", "ec": "black", "lw": 0.6})
        linhas.append(f"{i:2d}. {r['rotulo']}  ({r['risco_estrutural']:.4f})")
    ax.set_title("Birigui-SP · risco estrutural por setor censitário urbano (IBGE 2022)")
    ax.set_axis_off()
    ax_leg.set_axis_off()
    ax_leg.text(0, 1, f"Top {top} por risco\n\n" + "\n".join(linhas), va="top", ha="left", fontsize=9, family="monospace")
    ax_leg.text(0, 0, "Setores e localidades: IBGE, Censo 2022 e CNEFE 2022\nBairros (reserva): © OpenStreetMap contributors", va="bottom", ha="left", fontsize=8, color="#444444")
    fig.tight_layout()
    fig.savefig(destino, dpi=150)
    plt.close(fig)
    return destino


def resumo(base, gdf, m):
    estat = {}
    for col in ("pct_agua_inadequada", "pct_lixo_sem_coleta", "densidade_hab_km2", "risco_estrutural"):
        v = gdf[col]
        estat[col] = {"min": float(v.min()), "q1": float(v.quantile(0.25)), "mediana": float(v.median()), "q3": float(v.quantile(0.75)), "max": float(v.max()), "zeros": int((v == 0).sum()), "distintos": int(v.nunique())}
    m["estatisticas"] = estat
    ranking = gdf.drop(columns="geometry").sort_values(["risco_estrutural", "cd_setor"], ascending=[False, True]).reset_index(drop=True)
    ranking["posicao"] = ranking.index + 1
    m["top15"] = ranking.head(15).to_dict("records")
    amostra = base.sample(10, random_state=SEMENTE_EXEMPLOS).sort_values("CD_SETOR")
    m["exemplos_rotulo"] = amostra[["CD_SETOR", "rotulo", "origem_rotulo", "bairro", "cnefe_logradouro"]].to_dict("records")
    especiais = base.loc[base["CD_TIPO"] != "0", ["CD_SETOR", "CD_TIPO", "SITUACAO"]].rename(columns={"CD_SETOR": "cd_setor"})
    m["especiais_urbanos"] = especiais.merge(ranking, on="cd_setor").to_dict("records")
    m["n_setores"] = int(len(gdf))
    m["tamanho_geojson_bytes"] = GEOJSON.stat().st_size
    return m


def main():
    malha, basico, dom1, dom2 = carregar_fontes()
    universo = s.setores_urbanos(malha)
    m = {"setores_malha": int(len(malha)), "setores_urbanos": int(len(universo)), "rurais_excluidos": malha.loc[malha["SITUACAO"] != "Urbana", "CD_SETOR"].tolist()}
    base = s.montar_base(universo, basico, dom1, dom2)
    base, mc = calcular(base)
    m.update(mc)
    base = rotular(base, malha, m)
    gdf = montar_saida(base)
    s.exportar_geojson(gdf, GEOJSON)
    props, lido = s.validar_saida(GEOJSON, N_URBANOS)
    desenhar_mapa(lido, MAPA)
    m = resumo(base, lido, m)
    METRICAS.write_text(json.dumps(m, ensure_ascii=False, indent=1, default=str), encoding="utf-8")

    print(f"setores: {m['n_setores']} (malha {m['setores_malha']}, rurais excluídos {len(m['rurais_excluidos'])})")
    print("OSM:", m["osm"])
    print("CNEFE:", {k: v for k, v in m["cnefe"].items()})
    print("origem do rótulo:", m["origem_rotulo"], "| desambiguação:", m["desambiguacao"], "| origem do bairro:", m["origem_bairro"])
    print(f"fração 'Setor NNNN': {m['fracao_setor_nnnn']:.1%}")
    print("setores sem CNEFE:", m["setores_fallback"])
    print("\nexemplos de rótulo:")
    print(pd.DataFrame(m["exemplos_rotulo"]).to_string(index=False))
    print("domicílios vindos de v0007:", m["domicilios_de_v0007"])
    print("método do lixo:", m["metodo_lixo"])
    for col, lista in m["setores_mediana"].items():
        print(f"preenchidos com mediana em {col}: {len(lista)} {lista} (mediana {m['mediana_usada'][col]:.6f})")
    print("\nestatísticas:")
    print(pd.DataFrame(m["estatisticas"]).T)
    print("\ntop 15:")
    print(pd.DataFrame(m["top15"])[["posicao", "rotulo", "cd_setor", "domicilios", "populacao", "pct_agua_inadequada", "pct_lixo_sem_coleta", "densidade_hab_km2", "risco_estrutural"]].to_string(index=False))
    print("\nsetores especiais urbanos:")
    print(pd.DataFrame(m["especiais_urbanos"])[["posicao", "cd_setor", "CD_TIPO", "rotulo", "domicilios", "populacao", "area_km2", "densidade_hab_km2", "pct_agua_inadequada", "pct_lixo_sem_coleta", "risco_estrutural"]].to_string(index=False))
    print(f"\nGeoJSON: {GEOJSON} ({m['tamanho_geojson_bytes']:,} bytes) | mapa: {MAPA} | métricas: {METRICAS}")
    print("asserts: OK")


if __name__ == "__main__":
    main()
