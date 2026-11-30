# F3: ETL InfoDengue e clima

Traz para o banco o nível de alerta semanal de dengue (InfoDengue) e a previsão do tempo dos próximos 14 dias
(Open-Meteo). Responde à primeira pergunta do painel: "é hora de agir?".

> **Só dados agregados.** O InfoDengue publica contagens por município e semana epidemiológica. Nenhum dado de
> paciente (nome, CPF, endereço, data de nascimento) é lido, gravado ou versionado.

## Fluxo

```
API InfoDengue ──► infodengue.py ──► saida/alertas.csv ─┐
                                                       ├─► carregar.py ─────► Postgres local
API Open-Meteo ──► clima.py ──────► saida/clima.csv ───┘
                                                       └─► make prod-dados-carregar ──► produção (no deploy)
```

Os CSVs em `saida/` são a entrega: versionados, no formato do contrato entre ETL e carga (colunas da tabela sem
`created_at`, UTF-8, separador `,`, ponto decimal, datas ISO 8601). Ninguém conecta no banco de produção a partir
da própria máquina: lá, o container `etl` carrega os CSVs do commit em produção
([docs/arquitetura.md](../../docs/arquitetura.md#carga-de-dados-etl)).

## Como rodar

Na primeira vez (Ubuntu/WSL; o `venv` precisa do pacote `python3-venv`):

```bash
cd etl
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Depois, de `etl/f3-infodengue-clima/`:

```bash
../.venv/bin/python run.py        # consulta as APIs e regrava saida/alertas.csv e saida/clima.csv
export DATABASE_URL=postgresql://denguard:denguard@localhost:5433/denguard
../.venv/bin/python carregar.py   # upsert dos CSVs no Postgres local (make up antes)
../.venv/bin/python -m pytest     # testes, sem acesso à internet
```

Rodar `run.py` e `carregar.py` várias vezes não duplica nada: a carga é `INSERT ... ON CONFLICT DO UPDATE` pela
chave primária. As últimas semanas do InfoDengue são revisadas (nowcasting), então a carga sempre atualiza os
valores já existentes.

## Fontes

### InfoDengue (Fiocruz e FGV)

```
https://info.dengue.mat.br/api/alertcity?geocode=3506508&disease=dengue&format=json
    &ew_start=1&ew_end=53&ey_start=<ano anterior>&ey_end=<ano atual>
```

Pedimos do início do ano anterior até o fim do ano atual e ficamos com as **52 semanas mais recentes**. Assim
não é preciso calcular a semana epidemiológica de hoje, e a virada de ano funciona sozinha.

| Coluna em `alertas_cidade` | Campo da API | Regra |
|---|---|---|
| `geocode` | parâmetro | código IBGE do município (`municipios.py`) |
| `municipio` | fixo | nome em `municipios.py` |
| `se` | `SE` | inteiro `AAAASS`, por exemplo `202646` |
| `data_ini_se` | `data_iniSE` | epoch em **milissegundos**, convertido em data **em UTC** (em horário de Brasília a meia-noite cairia no sábado). O ETL para com erro se a data não for um domingo |
| `nivel` | `nivel` | 1 a 4. Semanas sem `nivel` são descartadas |
| `casos` | `casos` | notificados |
| `casos_est` | `casos_est` | estimados (nowcasting); pode ficar vazio na semana mais recente |
| `rt` | `Rt` | número reprodutivo |

### Open-Meteo

```
https://api.open-meteo.com/v1/forecast?latitude=-21.29&longitude=-50.34
    &daily=temperature_2m_max,temperature_2m_min,precipitation_sum
    &timezone=America/Sao_Paulo&forecast_days=14
```

Sem chave de API. A resposta vem em colunas (uma lista por variável); o `clima.py` transforma em uma linha por dia.

| Coluna em `clima_previsao` | Campo da API | Unidade |
|---|---|---|
| `geocode` | parâmetro | código IBGE |
| `data` | `daily.time` | data ISO, no fuso de São Paulo |
| `temp_min` | `daily.temperature_2m_min` | °C |
| `temp_max` | `daily.temperature_2m_max` | °C |
| `precip_mm` | `daily.precipitation_sum` | mm |

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `municipios.py` | Lista `MUNICIPIOS` (código IBGE, nome, coordenadas). Para o painel regional, acrescente cidades aqui com o código IBGE oficial |
| `http_client.py` | Interface `HttpClient` e a implementação real com `urllib`. Nos testes entra o `FakeHttpClient` |
| `infodengue.py` | Busca e transforma os alertas semanais |
| `clima.py` | Busca e transforma a previsão diária |
| `csv_saida.py` | Grava os CSVs no formato do contrato |
| `run.py` | Comando único: gera os dois CSVs para todos os municípios |
| `carregar.py` | Upsert dos CSVs no banco de `DATABASE_URL`. No container: `make dados-carregar` / `make prod-dados-carregar` |
| `json_log.py` | Logs em JSON, com as mesmas chaves dos logs do Laravel |

## Validação

- As últimas 4 semanas de `saida/alertas.csv` precisam bater com o site do InfoDengue para Birigui.
- Toda `data_ini_se` cai num domingo (o ETL confere sozinho). No banco:
  `SELECT bool_and(extract(dow FROM data_ini_se) = 0) FROM alertas_cidade;` deve devolver `t`.
- Depois de rodar `carregar.py` duas vezes: 52 linhas por município em `alertas_cidade` e 14 em `clima_previsao`.

## Créditos

InfoDengue (Fiocruz e FGV) e Open-Meteo.
