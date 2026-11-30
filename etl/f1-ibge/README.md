# F1 · ETL IBGE → tabela `setores` (Birigui-SP, IBGE 3506508)

Gera `saida/setores_birigui.geojson`: 269 setores censitários **urbanos** de Birigui com indicadores
estruturais e `risco_estrutural`. Depois faz o upsert na tabela `setores` do PostGIS.

## Como rodar (a partir da raiz do repositório)

```
python -m venv .venv
.venv/bin/pip install -r etl/requirements.txt
.venv/bin/python etl/f1-ibge/gerar_saida.py
DATABASE_URL=postgresql://usuario:senha@host:5432/banco .venv/bin/python etl/f1-ibge/carregar.py
```

O `gerar_saida.py` faz o seguinte:
1. baixa o que faltar em `brutos/`;
2. calcula os indicadores;
3. rotula os setores;
4. grava o GeoJSON e `saida/mapa_risco.png`;
5. valida o resultado com asserts;
6. grava as contagens em `saida/metricas_etapa3.json`.

O `carregar.py` faz `INSERT ... ON CONFLICT (cd_setor) DO UPDATE` numa única transação, sem TRUNCATE nem DELETE.
Sem Python no host, `make dados-carregar` roda a carga num container, junto com as fases F2 a F4
([docs/arquitetura.md](../../docs/arquitetura.md#carga-de-dados-etl)).
A geometria entra como `ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON(...), 4326))`.

## Arquivos

- `setores.py`: funções reutilizáveis para download, leitura, indicadores, ranking, rótulos, exportação e validação.
- `gerar_saida.py`: pipeline da etapa 2.
- `carregar.py`: carga no banco.
- `brutos/`: arquivos baixados, ignorados no git. Inclui `osm_bairros.json`, que é baixado uma vez e reaproveitado.
- `saida/`: GeoJSON, mapa, métricas e logs.

## Fontes

Base: `https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios`

| uso | URL |
|---|---|
| malha + AREA_KM2 | `{BASE}/malha_com_atributos/setores/gpkg/UF/SP/SP_setores_CD2022.gpkg` |
| dicionário da malha | `{BASE}/malha_com_atributos/Dicionario_de_dados_malha_agregados.xlsx` |
| dicionário dos agregados | `{BASE}/dicionario_de_dados_agregados_por_setores_censitarios_20261113.xlsx` |
| básico | `{BASE}/Agregados_por_Setor_csv/Agregados_por_setores_basico_BR_20260520.zip` |
| domicílio 1 | `{BASE}/Agregados_por_Setor_csv/Agregados_por_setores_caracteristicas_domicilio1_BR_20261021.zip` |
| domicílio 2 | `{BASE}/Agregados_por_Setor_csv/Agregados_por_setores_caracteristicas_domicilio2_BR_20250417.zip` |
| CNEFE 2022 de Birigui (localidade, logradouro) | `https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/Municipio/35_SP/3506508_BIRIGUI.zip` |
| dicionário do CNEFE | `https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/Dicionario_CNEFE_Censo_2022.xls` |
| bairros (reserva) | OpenStreetMap via Overpass API (`https://overpass-api.de/api/interpreter`): `place=neighbourhood` e `place=suburb` (nós, ways e relações) no bbox dos setores urbanos |

Bairros de reserva: **© OpenStreetMap contributors**, dados sob licença ODbL.

Colunas do CNEFE, conferidas no dicionário:
- `COD_SETOR`: Código do setor;
- `DSC_LOCALIDADE`: Localidade;
- `NOM_TIPO_SEGLOGR`: Tipo do logradouro;
- `NOM_TITULO_SEGLOGR`: Título do logradouro;
- `NOM_SEGLOGR`: Nome do logradouro;
- `COD_ESPECIE`: Espécie de endereço (1 = Domicílio particular).

## Códigos usados (descrição literal do dicionário)

| campo | código | arquivo | descrição no dicionário |
|---|---|---|---|
| domicilios | V00001 | dom1 | Domicílios Particulares Permanentes Ocupados |
| domicilios (reserva) | V0007 | basico | Total de Domicílios Particulares Ocupados (DPPO + DPIO) |
| populacao | V0001 | basico | Total de pessoas |
| água | V00111 | dom2 | Domicílios Particulares Permanentes Ocupados, Utiliza rede geral de distribuição |
| lixo não coletado | V00399 | dom2 | Domicílios Particulares Permanentes Ocupados, Lixo queimado na propriedade |
| lixo não coletado | V00400 | dom2 | Domicílios Particulares Permanentes Ocupados, Lixo enterrado na propriedade |
| lixo não coletado | V00401 | dom2 | Domicílios Particulares Permanentes Ocupados, Lixo jogado em terreno baldio, encosta ou área pública |
| lixo não coletado | V00402 | dom2 | Domicílios Particulares Permanentes Ocupados, Outro destino do lixo |
| lixo coletado (reserva) | V00397 | dom2 | Domicílios Particulares Permanentes Ocupados, Lixo coletado no domicílio por serviço de limpeza |
| lixo coletado (reserva) | V00398 | dom2 | Domicílios Particulares Permanentes Ocupados, Lixo depositado em caçamba de serviço de limpeza |
| area_km2 | AREA_KM2 | malha | Área do Setor Censitário em quilômetros quadrados |

## Decisões

1. **Universo:** só setores com `SITUACAO = "Urbana"` (269). Os 12 rurais saem, e entre eles está o setor da unidade prisional (`…000136`).
2. **Setores especiais:** a ILPI e os setores sem moradores ficam na tabela.
3. **domicilios:** V00001. Quando V00001 está sob sigilo ("X") ou o setor não aparece no dom1, usa-se V0007.
4. **populacao:** V0001. **area_km2:** AREA_KM2 da malha.
5. **pct_agua_inadequada** = max(domicilios − V00111, 0) / domicilios.
6. **pct_lixo_sem_coleta** = (V00399 + V00400 + V00401 + V00402) / domicilios.
   - Um "X" conta como 0 dentro da soma, desde que pelo menos uma das quatro parcelas seja numérica.
   - Se as quatro forem X, usa-se (domicilios − V00397 − V00398) / domicilios.
7. **Sigilo restante:** o pct fica vazio e é preenchido com a mediana municipal dos 269 urbanos, calculada só sobre os valores determinados.
8. **domicilios = 0:** os pct valem 0 e a densidade é calculada normalmente.
9. **Limites:** todo pct é limitado a [0, 1].
10. **densidade_hab_km2** = populacao / area_km2.
11. **risco_estrutural** (desde a etapa 3):
    - componente_agua = pct_agua_inadequada (o valor direto);
    - componente_lixo = pct_lixo_sem_coleta (o valor direto);
    - componente_densidade = rank_pct(densidade_hab_km2), com rank_pct = (rank(method="average") − 1) / (n − 1);
    - bruto = 0,4·água + 0,4·lixo + 0,2·densidade;
    - risco_estrutural = (bruto − min) / (max − min), arredondado para 4 casas.

    **Por quê:**
    - Em água e lixo a maioria dos setores vale zero (199 e 266 de 269). Nessas variáveis o ranking percentual transforma um único domicílio num salto de dezenas de posições.
    - Ele também dá aos empates em zero um valor intermediário (0,37 e 0,49), em vez de 0.
    - As proporções já estão em [0, 1] e não têm cauda, então podem entrar diretamente.
    - O rank fica só para a densidade, que tem cauda longa (mediana 4.561, máximo 42.090 hab/km²).
    - A normalização min-max no fim leva o setor de maior risco a 1 e o de menor a 0.
12. **Setor de cada endereço do CNEFE:** o `COD_SETOR` do CNEFE tem 16 caracteres, com sufixo "P". Ele é normalizado para os 15 dígitos.
    - O CNEFE é de 2024-05 e usa a divisão preliminar de setores: 22 dos seus códigos não existem na malha final.
    - Endereços com esses códigos órfãos são atribuídos ao setor da malha que contém a sua coordenada (LATITUDE/LONGITUDE, SIRGAS 2000).
13. **Rótulo e bairro** (desde a etapa 3):
    - Por setor, usam-se só os endereços de espécie 1 (domicílio particular). Se o setor não tiver nenhum, usam-se todos.
    - O nome é a `DSC_LOCALIDADE` mais frequente. Na falta dela, o logradouro completo (tipo + título + nome) mais frequente. Na falta de ambos, o nível anterior: OSM, depois `NM_NU`, depois "Setor NNNN".
    - Normalização dos textos: espaços colapsados; capitalização de título com partículas (de, da, do, das, dos, e) em minúsculas e algarismos romanos em maiúsculas.
    - Empates na contagem de frequência são resolvidos por ordem alfabética.
    - Nomes repetidos recebem " · " + o logradouro mais frequente do setor. Se ainda repetirem, ganham " 1", " 2"… na ordem de `cd_setor`.
    - `bairro` é a localidade do CNEFE; na falta dela, o bairro do OSM; na falta dos dois, nulo.
    - Assert: no máximo 10% dos rótulos no formato "Setor NNNN".
    - O CSV do CNEFE vem em ASCII, sem acentos. Por isso os nomes saem sem acento (ex.: "Jardim Sao Braz").
14. **Saída:** EPSG:4326 (o GDAL grava o CRS como `urn:ogc:def:crs:OGC:1.3:CRS84`, que é equivalente), MultiPolygon, 6 casas decimais.

## Contagens desta versão

- **Setores:** 269.
- **Domicílios via V0007:** 5 setores (`…030`, `…333`, `…341`, `…348`, `…349`).
- **Preenchidos com a mediana:**
  - água: 3 setores (`…329`, `…348`, `…384`); a mediana era 0;
  - lixo: 1 setor (`…348`); a mediana era 0.
- **Método do lixo:**
  - soma dos não coletados: 264;
  - domicilios = 0: 4;
  - mediana: 1;
  - subtração: 0.
- **CNEFE:** 66.670 endereços.
  - 63.413 casados pelo código e 3.257 pela coordenada.
  - Os 269 setores urbanos têm endereços: 251 só pelo código, 10 só pela coordenada e 8 pelos dois.
- **Origem dos rótulos:**
  - localidade do CNEFE: 269;
  - logradouro do CNEFE: 0;
  - OSM: 0;
  - NM_NU: 0;
  - código: 0.
- **Desambiguação:** 47 sem nenhuma, 167 com o logradouro, 55 com sufixo numérico.
- **bairro:** preenchido nos 269, todos com a localidade do CNEFE. São 108 bairros distintos.
