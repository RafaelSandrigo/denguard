# F4: simulação de dados de campo

Gera visitas, focos e denúncias **simulados** para os setores de Birigui, para que a view `prioridade_setor` tenha
cobertura, índice de foco, PE vencidos e pontos cegos antes de existirem dados reais de campo. Tudo sai com
`origem = 'simulado'` e pode ser apagado sem tocar nos dados reais.

> Só para o Postgres do Compose, local ou de produção. O `carregar.py` recusa qualquer host fora de `localhost`,
> `127.0.0.1`, `::1` e `postgres` (nome do serviço nos dois Composes). Em produção os dados simulados entram pelo
> `make prod-dados-carregar` e saem com `DELETE ... WHERE origem = 'simulado'`.

## Como rodar

Da raiz do repositório, com o venv de `etl/requirements.txt` e o banco local de pé (`make up`):

```bash
DATABASE_URL=postgresql://denguard:<senha do .env.local>@127.0.0.1:5433/denguard
python etl/f1-ibge/carregar.py                                  # setores
python etl/f2-cnpj/carregar.py                                  # pontos estratégicos
(cd etl/f3-infodengue-clima && python carregar.py)             # alertas e clima
python etl/f4-simulacao/simular.py --seed 2026 --ate 2026-11-30T03:00:00Z
python etl/f4-simulacao/carregar.py
(cd etl/f4-simulacao && python -m pytest)                       # testes, sem banco e sem rede
```

A ordem importa: a F4 lê os setores da F1 e os pontos da F2, e o `carregar.py` resolve cada vistoria pelo
`id_externo` do ponto estratégico já carregado.

| Parâmetro | Padrão | Efeito |
|---|---|---|
| `--seed` | `2026` | Semente do `numpy.random.default_rng`. |
| `--ate` | agora em UTC, truncado no minuto | Âncora da simulação, em ISO 8601 (sem fuso = UTC). |
| `--saida` | `etl/f4-simulacao/saida/` | Pasta dos CSVs. |
| `--cenarios` | não grava | Caminho de um CSV `cd_setor,cenario` com o cenário sorteado de cada setor, para conferência. Não é carregado no banco; grave fora do repositório. |

Mesma seed e mesma âncora geram arquivos idênticos byte a byte (`test_mesma_seed_e_ancora_geram_arquivos_identicos`).
Os CSVs versionados foram gerados com `--seed 2026 --ate 2026-11-30T03:00:00Z`.

## Saídas

UTF-8, separador `,`, ponto decimal, datas ISO 8601 em UTC (`2026-11-27T19:59:33Z`), `lat`/`lon` no lugar de `geom`
(7 casas). Campo vazio vira `NULL` na carga.

| Arquivo | Colunas | Tabela |
|---|---|---|
| `visitas.csv` | `id_externo`, `cd_setor`, `pe_id_externo`, `tipo_imovel`, `situacao`, `tem_foco`, `agente`, `lat`, `lon`, `visitado_em`, `origem` | `visitas` |
| `focos.csv` | `visita_id_externo`, `tipo_deposito`, `quantidade`, `foto_path` | `focos` |
| `denuncias.csv` | `cd_setor`, `lat`, `lon`, `descricao`, `foto_path`, `status`, `visita_id`, `origem`, `criado_em` | `denuncias` |

As tabelas não têm coluna para as chaves da simulação, então elas existem só no CSV:

- `visitas.id_externo` (`sim-v-000001`...) liga cada linha de `focos.csv` à sua visita (`visita_id_externo`).
- `visitas.pe_id_externo` é o `id_externo` do ponto estratégico da F2; o `carregar.py` troca pelo `ponto_estrategico_id`.

O container `etl` (`make dados-carregar`, `make prod-dados-carregar`) carrega estes mesmos arquivos, depois das
fases F1 a F3; veja [docs/arquitetura.md](../../docs/arquitetura.md#carga-de-dados-etl).

## Data de referência

A view usa como referência a **última visita simulada** (`MAX(visitado_em)`), não a âncora. Por isso a simulação
calcula primeiro o último instante útil até a âncora (dia útil, até 16:59:59 em Brasília) e sorteia todas as datas
a partir dele. A âncora `2026-11-30T03:00:00Z` (domingo à noite em Brasília) vira `2026-11-27T19:59:59Z` (sexta,
16:59:59), e a simulação confere que a última visita gerada cai nas 24 horas anteriores a essa referência.

## Cenários por setor

Sorteados com a seed, sobre os 269 setores da F1:

| Cenário | Regra | Setores |
|---|---|---|
| `SEM_VISITA_RISCO_ALTO` | 8 sorteados entre os 25 de maior `risco_estrutural`; pontos cegos de propósito | 8 |
| `SEM_VISITA` | O restante até 40% dos setores. Setores sem ponto estratégico têm peso 3, para preservar os 70/30 dos PE. Setores com 1 domicílio entram aqui porque nenhuma contagem inteira dá cobertura entre 20% e 60% | 100 |
| `SEM_DOMICILIO` | `domicilios = 0`: não recebe visita (a view trata a cobertura como 1) | 4 |
| `COBERTURA_BAIXA` | 15% dos visitados, cobertura entre 10% e 20% | 24 |
| `FOCO_ALTO` | 10% dos visitados, taxa de foco entre 6% e 8% | 16 |
| `NORMAL` | Os demais visitados, cobertura entre 20% e 60% | 117 |

As proporções ficam em `Proporcoes` (`cenarios.py`). Para ajustá-las, mude só esses valores.

## Regras de geração

- **Visitas a imóveis.** `round(cobertura × domicilios)` visitas `trabalhado`, limitadas à faixa do cenário, em
  pontos sorteados em EPSG:31982 dentro do polígono do setor e convertidos para WGS 84. As vistorias de PE dos
  últimos 30 dias entram nessa conta, porque a view as soma na cobertura. Mais 10% de visitas `fechado` (70%) ou
  `recusado` (30%), que a view não conta como cobertura. Tipo: residência 85%, comércio 8%, terreno baldio 5%,
  outro 2%. Datas nos últimos 30 dias, em dias úteis, das 8h às 17h de Brasília, gravadas em UTC.
- **Agentes.** Códigos `ACE-01` a `ACE-12`, sem nome de pessoa.
- **Foco.** Taxa do setor: `clip(0,08 × risco^0,7 + normal(0; 0,01), 0, 0,08)`; no `FOCO_ALTO`, `uniform(0,06; 0,08)`.
  O número de focos é `floor(taxa × trabalhadas)`, o que garante índice de foco de no máximo 8%. Os focos de PE dos
  últimos 30 dias saem do mesmo limite.
- **Depósitos** (LIRAa, como no schema). Cada visita com foco tem de 1 a 3 depósitos.

  | Grupo | Categorias da F2 | Distribuição |
  |---|---|---|
  | residência | imóveis | A1 10%, A2 30%, B 35%, C 10%, D1 3%, D2 7%, E 5% |
  | borracharia | `borracharia`, `pneus` | D1 70%, D2 15%, B 10%, C 5% |
  | ferro-velho | `desmanche`, `sucata_reciclagem` | D2 60%, D1 20%, B 15%, C 5% |
  | outros PE | `lava_rapido`, `cemiterio`, `outro` | B 40%, D2 30%, C 20%, D1 10% |

- **Pontos estratégicos.** Cada PE ativo com setor recebe uma vistoria:
  - 70% em dia, até 15 dias antes da referência;
  - 30% vencidos, metade entre 16 e 29 dias, metade entre 31 e 45 dias.

  Os PE de setores `SEM_VISITA*` ficam sempre entre 31 e 45 dias, para não dar cobertura ao setor. Os vencidos
  restantes têm peso 4 nos setores de `COBERTURA_BAIXA`, para que o motivo "PE vencidos" apareça no topo do ranking.
  Foco nas vistorias: de 15% a 25% nos grupos borracharia e ferro-velho, 5% nos outros PE. Os MEIs da F2 não têm
  coordenada: a vistoria recebe um ponto sorteado dentro do setor deles.
- **Denúncias.** De 30 a 50, com probabilidade proporcional a `risco + 0,1`. Pelo menos 5 vão para setores
  `SEM_VISITA*`. Ponto dentro do polígono, `status = pendente`, texto de uma lista fixa e nenhum dado pessoal.

## Carga

O `carregar.py` faz tudo numa transação:

1. `DELETE FROM denuncias WHERE origem = 'simulado'` e `DELETE FROM visitas WHERE origem = 'simulado'`. Os focos
   saem junto, pelo `ON DELETE CASCADE`. Nunca `TRUNCATE` e nunca `DELETE` sem o filtro de origem.
2. Insere visitas, focos e denúncias.

Rodar a carga duas vezes deixa o banco com as mesmas contagens.

### Dependência com a F2

- A F4 roda **depois** da F2: o `carregar.py` troca o `pe_id_externo` de cada vistoria pelo `id` do ponto já
  carregado e para com erro se não achar o ponto. Recarregar a F2 depois não quebra a ligação, porque o upsert da F2
  mantém o `id` pelo `id_externo`.
- A F4 só simula vistorias de PE **ativos e com `cd_setor`**. Os 6 PEs da F2 sem setor (3 MEIs sem coordenada, 1 a
  76 m do setor urbano mais próximo e 2 na zona rural) não recebem vistoria e não entram nos 70/30.
- Quem marca esses 6 como `ativo = false` é a F2, não a F4. Enquanto o CSV da F2 os trouxer ativos, o
  `03_testes.sql` acusa "ponto estrategico sem setor"; a simulação e a view não mudam, porque a view só conta PE
  ativo com `cd_setor`.

## Efeitos na view que vale conhecer

- **Motivos em amostra pequena.** Com menos de 20 imóveis vistoriados nos últimos 30 dias, os motivos de cobertura
  e de foco da coluna `motivos` usam contagem em vez de porcentagem: `cobertura baixa (4 de 166 domicílios)`,
  `foco em 1 de 1 imóvel vistoriado`. Com 20 ou mais, voltam à porcentagem. Sem visita trabalhada
  (`foco_estimado = true`) não há motivo de foco.
- **Foco acima de 4% é teto.** O `c_foco` satura em 1 quando o índice de foco chega a 4%. Nesse setor, uma visita
  nova com foco não aumenta o `c_foco`, mas aumenta a cobertura e reduz o `c_sem_cobertura`: a nota cai um pouco.
  Exemplo da simulação: o setor da posição 10 (índice 4,0%) recebeu 1 visita com foco e foi de 0,5479 para 0,5445,
  caindo para a posição 11.

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `simular.py` | Comando: monta a simulação e grava os CSVs |
| `cenarios.py` | Sorteio de cenários, cobertura e taxa de foco por setor |
| `pontos.py` | Classes de vistoria dos PE (em dia ou vencido) e focos de PE |
| `visitas.py` | Visitas a imóveis, vistorias de PE e depósitos |
| `datas.py` | Âncora, último instante útil e sorteio de datas |
| `geo.py` | Sorteio de pontos dentro do polígono |
| `entrada.py` | Leitura dos setores da F1 e dos pontos da F2 |
| `carregar.py` | Carga no Postgres do Compose (local ou produção) |
| `json_log.py` | Logs em JSON, com as mesmas chaves dos logs do Laravel |
