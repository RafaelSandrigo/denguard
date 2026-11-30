# F2: Pontos estratégicos (CNPJ)

Lista de estabelecimentos de Birigui com atividade que costuma acumular água parada (borracharia, lava-rápido, pneus, desmanche, sucata e reciclagem, cemitério), com coordenadas, para a tabela `pontos_estrategicos`.

O resultado já está pronto em `saida/pontos_estrategicos.csv`. Para usar os dados, não é preciso rodar o pipeline.

## Só quero os dados no banco

Com o Postgres local de pé e as tabelas criadas:

```
python -m pip install -r etl/requirements.txt
set DATABASE_URL=postgresql://denguard:denguard@127.0.0.1:5433/denguard
python etl/f2-cnpj/carregar.py
```

No Linux/Mac, troque `set` por `export`. Pode rodar quantas vezes quiser: o script atualiza os registros pelo CNPJ e não duplica nada. Quando existir o `php artisan dados:carregar`, ele substitui este passo.

## Quero refazer os dados do zero

Só é necessário para atualizar com uma base nova da Receita ou mudar alguma regra do filtro.

1. Baixe dos Dados Abertos do CNPJ (pasta do mês mais recente) e coloque em `etl/f2-cnpj/brutos/`: `Cnaes.zip`, `Municipios.zip`, `Estabelecimentos0.zip` a `9` e `Empresas0.zip` a `9`. São uns 7 GB e a pasta não vai para o Git.
2. Rode na ordem:

```
python etl/f2-cnpj/filtrar.py        # uns 15 min
python etl/f2-cnpj/geocodificar.py   # 5 a 20 min
python etl/f2-cnpj/montar_csv.py
python etl/f2-cnpj/carregar.py
```

O que cada um faz:

- `filtrar.py`: lê os ZIPs e separa as empresas ativas de Birigui com CNAE da lista.
- `geocodificar.py`: transforma o endereço em latitude e longitude usando o Nominatim (OpenStreetMap). Faz 1 consulta por segundo, que é a regra do serviço, e guarda as respostas em cache para não repetir.
- `montar_csv.py`: gera o CSV final e junta os pontos do `manuais.csv`.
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
- Os 2 cemitérios públicos não aparecem no CNPJ com esse CNAE. Foram incluídos à mão no `manuais.csv`, com a coordenada conferida no mapa.

## Privacidade (LGPD e regra 6.9 do Hack Brasil)

- A razão social não é usada. No MEI ela é o CPF mais o nome completo, e em empresa de um sócio só costuma ser o nome do dono.
- O campo `nome` é o nome fantasia. Quando a empresa é de pessoa física ou o nome fantasia é só o nome do dono, aparece a descrição da atividade (ex.: "Serviços de borracharia para veículos automotores").
- A API não deve devolver o `cnpj`: o CNPJ de um MEI leva direto ao dono numa consulta pública.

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

Por categoria: lava_rapido 107, desmanche 72, pneus 43, borracharia 39, sucata_reciclagem 36, outro 27, cemiterio 5.

Precisão da coordenada: `rua` 320, `endereco` 6, `cep` 1, `manual` 2.

Os 329 estão sem `cd_setor` até a tabela `setores` (F1) ser carregada. Depois disso, basta rodar o `carregar.py` de novo.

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
- Os sem coordenada são endereços que o OpenStreetMap não encontrou, ou ruas de nome genérico ("Rua A", "Rua Tres") que existem em vários bairros. A lista fica em `saida/sem_geocodigo.csv` (local). Para incluir um deles, coloque a linha com o `cnpj` e a coordenada certa no `manuais.csv` e rode de novo o `montar_csv.py` e o `carregar.py`.

## Validação

Conferi no geojson.io: os pontos cobrem a área urbana de Birigui, os 2 cemitérios públicos caem em cima dos cemitérios e 5 borracharias caem em ruas que batem com o bairro.

## Limitações

- Na maioria dos pontos (`precisao_geo = rua`) a coordenada é o meio da rua, não a porta. O OpenStreetMap quase não tem numeração em Birigui. Endereços da mesma rua ficam no mesmo ponto (ex.: Rua Bahia, do 634 ao 2318), e em avenida longa o ponto pode cair no setor censitário vizinho.
- Pontos em rodovia sem número ficam todos no mesmo ponto da via.
- Uma melhoria possível é geocodificar pelo CNEFE 2022 do IBGE, que já traz coordenada por endereço.

## Créditos

- Receita Federal do Brasil, Dados Abertos do CNPJ.
- Geocodificação: Nominatim, © colaboradores do OpenStreetMap (ODbL).