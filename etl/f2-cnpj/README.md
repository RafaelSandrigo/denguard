# F2: Pontos estratégicos (CNPJ)

Lista de estabelecimentos de Birigui com atividade que costuma acumular água parada (borracharia, lava-rápido, pneus, desmanche, sucata e reciclagem, cemitério), para a tabela `pontos_estrategicos`. Empresas aparecem no mapa; MEI entra só na contagem do setor, sem dado que identifique a pessoa.

O resultado já está pronto em `saida/pontos_estrategicos.csv`. Para usar os dados, não é preciso rodar o pipeline.

## Só quero os dados no banco

Com o Postgres local de pé, as tabelas criadas e os setores da F1 carregados (`python etl/f1-ibge/carregar.py`), porque o `cd_setor` aponta para a tabela `setores`:

```
python -m pip install -r etl/requirements.txt
set DATABASE_URL=postgresql://denguard:denguard@127.0.0.1:5433/denguard
python etl/f2-cnpj/carregar.py
```

No Linux/Mac, troque `set` por `export`. Pode rodar quantas vezes quiser: o script atualiza os registros pelo `id_externo` e não duplica nada. Sem Python no host, `make dados-carregar` faz este passo num container, junto com as outras fases (F1 → F4); em produção, `make prod-dados-carregar`. Detalhes em [docs/arquitetura.md](../../docs/arquitetura.md#carga-de-dados-etl).

## Quero refazer os dados do zero

Só é necessário para atualizar com uma base nova da Receita ou mudar alguma regra do filtro.

1. Baixe dos Dados Abertos do CNPJ (pasta do mês mais recente) e coloque em `etl/f2-cnpj/brutos/`: `Cnaes.zip`, `Municipios.zip`, `Estabelecimentos0.zip` a `9` e `Empresas0.zip` a `9`. São uns 7 GB e a pasta não vai para o Git.
2. Defina a chave do `id_externo`. Gere uma vez com `python -c "import secrets;print(secrets.token_hex(32))"` e guarde fora do repositório. Sem a mesma chave, todos os `id_externo` mudam.
3. Rode na ordem:

```
set F2_ID_SEGREDO=sua_chave
python etl/f2-cnpj/filtrar.py        # uns 15 min
python etl/f2-cnpj/geocodificar.py   # 5 a 20 min
python etl/f2-cnpj/montar_csv.py
python etl/f2-cnpj/carregar.py
```

O que cada um faz:

- `filtrar.py`: lê os ZIPs e separa as empresas ativas de Birigui com CNAE da lista.
- `geocodificar.py`: transforma o endereço em latitude e longitude usando o Nominatim (OpenStreetMap). Faz 1 consulta por segundo, que é a regra do serviço, e guarda as respostas em cache para não repetir.
- `montar_csv.py`: calcula o setor de cada ponto com os setores da F1 (`etl/f1-ibge/saida/setores_birigui.geojson`), marca `ativo = false` quem fica fora dos setores, troca o CNPJ pelo `id_externo`, tira endereço e coordenada dos MEIs, junta os pontos do `manuais.csv` e gera o CSV final.
- `carregar.py`: grava no banco.

Os arquivos intermediários ficam em `saida/` e não vão para o Git, porque têm CNPJ e endereço de MEI.

## Regras do filtro

- Município pelo código da Receita, **6229** (não é o código do IBGE, 3506508). Só empresas com situação ativa.
- CNAEs usados:

| CNAE | Categoria |
|---|---|
| 4520-0/06 | borracharia |
| 4520-0/05 | lava_rapido |
| 4530-7/05, 4530-7/02, 2212-9/00 | pneus |
| 4530-7/04 | desmanche |
| 4687-7/01, 4687-7/02, 4687-7/03, 3831-9/01, 3831-9/99, 3832-7/00, 3839-4/99 | sucata_reciclagem |
| 9603-3/01 | cemiterio |
| 3811-4/00, 3821-1/00 | outro |

- Se o CNAE da lista for o principal, a empresa entra. Se for só secundário, ela entra apenas quando o nome tem uma palavra do ramo (pneu, borracharia, lava, posto, sucata, mecânica...). Muita empresa cadastra dezenas de CNAEs secundários que não exerce: sem essa regra, uma exportadora de calçados entrava como loja de pneus.
- MEI entra mesmo pelo secundário. O MEI só pode cadastrar poucas atividades, e o nome dele é o nome da pessoa, então o teste de palavra não funcionaria.
- O CNAE 2219-6/00 (artefatos de borracha) ficou de fora porque em Birigui são fábricas de solado de calçado.
- Os 2 cemitérios públicos não aparecem no CNPJ com esse CNAE: funcionam com o CNPJ da prefeitura. Foram incluídos à mão no `manuais.csv`, com a coordenada conferida no mapa.

## Privacidade (LGPD e regra 6.9 do Hack Brasil)

- MEI é identificado pela natureza jurídica 2135 (empresário individual). No CSV e no banco ele não tem CNPJ, endereço nem coordenada: fica só com categoria, CNAE e `cd_setor`, que é calculado antes de descartar a coordenada. Ele conta no ranking do setor (`pe_total` e `pe_vencidos` da view), mas não aparece no mapa (`mei = true`).
- O CNPJ não é guardado. A coluna `id_externo` é o HMAC-SHA256 do CNPJ com a chave `F2_ID_SEGREDO`; nos pontos manuais, é o HMAC de `manual:` + nome. Sem a chave, não dá para voltar do código ao CNPJ.
- A razão social não é usada. O `nome` de MEI é a descrição da atividade; nas demais empresas é o nome fantasia, ou a descrição quando o fantasia é só o nome do dono.
- A API deve devolver apenas os pontos com `mei = false`.

## Números

| Etapa | Quantidade |
|---|---|
| Encontrados no filtro inicial | 466 |
| Descartados pela regra do CNAE secundário | 70 |
| Mantidos | 396 (319 de pessoa física, 31 com nome fantasia) |
| Sem coordenada | 69 |
| Com coordenada | 327 |
| Cemitérios públicos incluídos à mão | 2 |
| **Total no banco** | **329** |

| No banco | Quantidade |
|---|---|
| Ativos (com setor) | 323 |
| No mapa (empresas e cemitérios ativos) | 65 |
| MEI ativos, só na contagem do setor | 258 |
| Inativos: sem setor (zona rural, fora dos setores da F1) | 6 (3 empresas e 3 MEI) |

Ponto sem setor sai com `ativo = false` no `montar_csv.py`: fica no banco, mas não aparece no mapa nem conta
no ranking. O `carregar.py` imprime `ativos: 323`, `mei: 261` (inclui os 3 inativos) e `no mapa: 65`.

Por categoria: lava_rapido 107, desmanche 72, pneus 43, borracharia 39, sucata_reciclagem 36, outro 27, cemiterio 5.

Precisão da coordenada: `rua` 320, `endereco` 6, `cep` 1, `manual` 2.

## O que ficou de fora

| Categoria | Descartados pelo filtro | Sem coordenada |
|---|---|---|
| lava_rapido | 7 | 22 |
| desmanche | 4 | 18 |
| sucata_reciclagem | 11 | 11 |
| pneus | 27 | 8 |
| borracharia | 3 | 6 |
| outro | 17 | 4 |
| cemiterio | 1 | 0 |
| **Total** | **70** | **69** |

- Os descartados são, na maioria, empresas de outro ramo com o CNAE apenas no cadastro.
- Os sem coordenada são endereços que o OpenStreetMap não encontrou, ou ruas de nome genérico ("Rua A", "Rua Tres") que existem em vários bairros. A lista fica em `saida/sem_geocodigo.csv` (local). Para incluir uma empresa, coloque no `manuais.csv` uma linha com o CNPJ (está no `saida/estabelecimentos_geo.csv`) e a coordenada certa, e rode de novo o `montar_csv.py` e o `carregar.py`. **Não faça isso com MEI**: o `manuais.csv` vai para o Git.

## Validação

Conferi no geojson.io: os pontos cobrem a área urbana de Birigui, os 2 cemitérios públicos caem em cima dos cemitérios e 5 borracharias caem em ruas que batem com o bairro. Na carga local, a soma de `pe_total` da view `prioridade_setor` bate com os 323 pontos com setor.

## Limitações

- Na maioria dos pontos (`precisao_geo = rua`) a coordenada é o meio da rua, não a porta. O OpenStreetMap quase não tem numeração em Birigui. Endereços da mesma rua ficam no mesmo ponto (ex.: Rua Bahia, do 634 ao 2318), e em avenida longa o ponto pode cair no setor censitário vizinho. Isso vale também para o setor calculado dos MEIs.
- Nos MEIs, o `precisao_geo` indica a confiança do setor calculado, já que a coordenada não é guardada.
- Pontos em rodovia sem número ficam todos no mesmo ponto da via.
- Uma melhoria possível é geocodificar pelo CNEFE 2022 do IBGE, que já traz coordenada por endereço.

## Créditos

- Receita Federal do Brasil, Dados Abertos do CNPJ.
- IBGE, setores censitários (via F1).
- Geocodificação: Nominatim, © colaboradores do OpenStreetMap (ODbL).
