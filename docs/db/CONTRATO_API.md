# Contrato da API

Base: `/api/v1`. JSON em `snake_case`. Datas em ISO 8601 UTC. Coordenadas em WGS84 (SRID 4326), GeoJSON com `[lon, lat]`.

## Enums

| Campo | Valores |
|---|---|
| `tipo_imovel` | `residencia`, `comercio`, `terreno_baldio`, `ponto_estrategico`, `outro` |
| `situacao` | `trabalhado`, `fechado`, `recusado` |
| `tipo_deposito` | `A1`, `A2`, `B`, `C`, `D1`, `D2`, `E` |
| `categoria` (PE) | `borracharia`, `lava_rapido`, `pneus`, `desmanche`, `sucata_reciclagem`, `cemiterio`, `outro` |
| `precisao_geo` | `endereco`, `rua`, `cep`, `manual` |
| `origem` | `campo`, `simulado`, `cidadao`, `cnpj`, `manual`, `osm` |

## GET /alerta

```json
{
  "geocode": "3506508",
  "municipio": "Birigui",
  "se": 202647,
  "data_ini_se": "2026-11-22",
  "nivel": 3,
  "casos_est": 12.5,
  "rt": 1.2,
  "tendencia": "subindo",
  "historico": [{ "se": 202646, "casos_est": 9.0, "nivel": 2 }],
  "previsao": [{ "data": "2026-12-01", "temp_min": 21.0, "temp_max": 33.5, "precip_mm": 12.0 }]
}
```

`tendencia`: `subindo` se `rt > 1` nas 2 últimas semanas, `caindo` se `rt < 1` nas 2 últimas, senão `estavel`. Histórico das últimas 12 semanas. `nivel`: 1 verde, 2 amarelo, 3 laranja, 4 vermelho.

- Município fixo, sem parâmetro: Birigui (`3506508`), configurado em `config/denguard.php`.
- `historico`: as 12 semanas **anteriores** à atual (a atual não entra), da mais recente para a mais antiga;
  menos itens se houver menos semanas carregadas.
- `previsao`: de hoje em diante (hoje no fuso do município, `America/Sao_Paulo`), em ordem de `data`.
- `casos_est`, `rt`, `temp_min`, `temp_max` e `precip_mm` podem ser `null`.
- Sem nenhum alerta carregado para o município: `404`.

```json
{ "erro": "nao_encontrado", "mensagem": "Nenhum alerta carregado para o município 3506508." }
```

## GET /setores

GeoJSON `FeatureCollection`. Cada `properties` traz todas as colunas da view `prioridade_setor`, exceto
`data_referencia`, que vem uma vez só no topo da coleção. Coordenadas da geometria com 6 casas decimais
(~10 cm). Features em ordem de `ranking` (empate: `cd_setor`). Números decimais saem sempre como número
(`0.0`, não `"0.0000"`); `indice_foco_30d` é `null` quando não houve imóvel trabalhado em 30 dias.

```json
{
  "type": "FeatureCollection",
  "data_referencia": "2026-11-29T18:00:00Z",
  "features": [{
    "type": "Feature",
    "geometry": { "type": "MultiPolygon", "coordinates": [] },
    "properties": {
      "cd_setor": "350650805000002",
      "rotulo": "Jd Alvorada",
      "bairro": "Jd Alvorada",
      "domicilios": 300,
      "risco_estrutural": 0.9,
      "imoveis_trabalhados_30d": 0,
      "imoveis_com_foco_30d": 0,
      "cobertura_30d": 0.0,
      "indice_foco_30d": null,
      "foco_estimado": true,
      "pe_total": 0,
      "pe_vencidos": 0,
      "denuncias_pendentes": 0,
      "c_risco": 0.9,
      "c_sem_cobertura": 1.0,
      "c_foco": 0.9,
      "c_pe": 0.0,
      "prioridade": 0.84,
      "ponto_cego": true,
      "ranking": 1,
      "motivos": ["risco estrutural alto (0,90)", "sem vistoria nos últimos 30 dias", "ponto cego"]
    }
  }]
}
```

`motivos` (`text[]` na view, array de strings no JSON) explica a prioridade do setor, na ordem abaixo. A lista
pode vir vazia. Os textos são gerados pela view `prioridade_setor`; a API repassa sem recalcular.

| Motivo | Quando aparece | Texto |
|---|---|---|
| Risco estrutural | `risco_estrutural > 0,6` | `risco estrutural alto (0,90)` |
| Cobertura | `c_sem_cobertura > 0,6` sem nenhum imóvel vistoriado em 30 dias | `sem vistoria nos últimos 30 dias` |
| | `c_sem_cobertura > 0,6` com menos de 20 imóveis vistoriados | `cobertura baixa (4 de 166 domicílios)` |
| | `c_sem_cobertura > 0,6` com 20 ou mais | `cobertura baixa nos últimos 30 dias (15%)` |
| Foco | `c_foco > 0,6` e `foco_estimado = false`, com menos de 20 imóveis vistoriados | `foco em 1 de 1 imóvel vistoriado`, `foco em 1 de 9 imóveis vistoriados` |
| | `c_foco > 0,6` e `foco_estimado = false`, com 20 ou mais | `índice de foco alto (6,1%)` |
| Ponto cego | `ponto_cego = true` | `ponto cego` |
| Pontos estratégicos | `pe_vencidos > 0` | `1 ponto estratégico vencido`, `3 pontos estratégicos vencidos` |

Com `foco_estimado = true` não há motivo de foco: o `c_foco` é o próprio risco estrutural, já coberto pelo motivo
de risco e pelo de cobertura. Abaixo de 20 imóveis vistoriados, a contagem substitui a porcentagem, que engana em
amostra pequena.

## GET /ranking?limite=10

Mesmas `properties` de `/setores`, incluindo `motivos`, sem geometria, ordenado por `ranking` (empate: `cd_setor`).

```json
{ "data_referencia": "2026-11-29T18:00:00Z", "setores": [{ "cd_setor": "350650805000002", "ranking": 1, "...": "..." }] }
```

`limite`: inteiro de 1 até o número de setores carregados; padrão 10. Fora disso, `422`. O corte é pela
quantidade de linhas, mesmo no meio de um empate de `ranking`.

## GET /pontos-cegos

Mesmas `properties` de `/setores`, incluindo `motivos`, filtrado por `ponto_cego = true`, ordenado por
`risco_estrutural` desc (empate: `cd_setor`). Mesmo envelope de `/ranking` (`{ "data_referencia": "...", "setores": [...] }`),
sem `limite`: vêm todos os pontos cegos.

## GET /pontos-estrategicos?vencidos=true

GeoJSON `FeatureCollection` de pontos.

```json
{
  "type": "Feature",
  "geometry": { "type": "Point", "coordinates": [-50.345, -21.295] },
  "properties": {
    "id": 1,
    "nome": "Borracharia X",
    "categoria": "borracharia",
    "cnae": "4520006",
    "endereco": "Rua ..., 123",
    "precisao_geo": "endereco",
    "origem": "cnpj",
    "cd_setor": "350650805000001",
    "ultima_visita": null,
    "dias_sem_vistoria": null,
    "vencido": true
  }
}
```

`vencido`: sem visita ou última visita há mais de 15 dias da `data_referencia` (a mesma regra de `pe_vencidos`
na view).

- Coleção: `{ "type": "FeatureCollection", "data_referencia": "2026-11-29T18:00:00Z", "features": [...] }`,
  em ordem de `id`, coordenadas com 6 casas decimais.
- Só pontos com `ativo = true` e `mei = false`. MEI não tem endereço nem coordenada (privacidade) e só conta
  em `pe_total`/`pe_vencidos` do setor. `id_externo` e `mei` nunca saem na API.
- `vencidos=true`: só os vencidos; `vencidos=false`: só os em dia; sem o parâmetro: todos. Outro valor: `422`.
- `ultima_visita`: ISO 8601 UTC ou `null`. `dias_sem_vistoria`: dias inteiros (arredondados para baixo) entre
  `ultima_visita` e `data_referencia`, nunca negativo (visita depois da `data_referencia` conta `0`); `null` se
  nunca houve visita.
- Ponto fora dos setores carregados: `cd_setor: null`.

## POST /visitas

`multipart/form-data`. Foto: até 5 MB, `jpeg`, `png` ou `webp`, com até 8000 px de lado e até 16 megapixels (acima disso, `422`). Limite: 30 requisições por minuto por IP.

| Campo | Tipo | Obrigatório |
|---|---|---|
| `lat`, `lon` | número | sim |
| `tipo_imovel` | enum | sim |
| `situacao` | enum | sim |
| `tem_foco` | booleano | sim |
| `agente` | texto | sim |
| `ponto_estrategico_id` | inteiro | se `tipo_imovel = ponto_estrategico` |
| `focos[i][tipo_deposito]` | enum | se `tem_foco` |
| `focos[i][quantidade]` | inteiro | não, padrão 1 |
| `focos[i][foto]` | arquivo | não |
| `denuncia_id` | inteiro | não, marca a denúncia como `vistoriada` |

`cd_setor` é calculado no backend com `ST_Contains`. Fora dos setores carregados: `422`. `visitado_em` é sempre `now()` do servidor, nunca enviado pelo cliente, e `origem` é sempre `campo`.

Resposta `201`:

```json
{ "id": 42, "cd_setor": "350650805000001", "setor": { "ranking": 2, "prioridade": 0.61 } }
```

`setor` vem da view `prioridade_setor` depois de gravar, então o `ranking` e a `prioridade` já contam esta visita.

- Booleano (`tem_foco`): `true`, `false`, `1` ou `0`.
- `lat` entre -90 e 90 e `lon` entre -180 e 180. Fora dos setores, o erro sai em `lat` e em `lon`:
  `"fora dos setores carregados: lat -21.4, lon -50.5; esperado ponto dentro de um setor"`.
- `agente`: até 100 caracteres. `focos[i][quantidade]`: inteiro de 1 a 999.
- Até 3 focos por visita (cabe no limite de 20 MB por requisição do nginx e do PHP).
- Coerência, tudo `422`:
  - `focos` é obrigatório com `tem_foco = true` e proibido com `tem_foco = false`;
  - `tem_foco = true` só com `situacao = trabalhado`;
  - `ponto_estrategico_id` só com `tipo_imovel = ponto_estrategico`, e o ponto precisa estar ativo e não ser MEI.
    O `cd_setor` da visita vem da localização, mesmo que o ponto esteja em outro setor;
  - `denuncia_id` precisa ser de uma denúncia `pendente`; a visita marca `status = vistoriada` e grava
    `denuncias.visita_id`.
- Foto: validada pelo conteúdo (não pela extensão), até 8000 px de lado. É recodificada no servidor, o que
  descarta EXIF e GPS do celular; a orientação do EXIF é aplicada antes. Fica no disco `public` do Laravel em
  `focos/<uuid>.<ext>`, e `focos.foto_path` guarda esse caminho. Nenhum endpoint devolve a foto por enquanto.
- Tudo numa transação: se a gravação falhar, nada fica no banco e as fotos já salvas são apagadas.

## POST /denuncias

Rota pública, sem login, para o cidadão. `multipart/form-data`. Limite por IP: 5 por minuto e 30 por hora
(`config/denguard.php`); acima disso, `429`.

| Campo | Tipo | Obrigatório |
|---|---|---|
| `lat`, `lon` | número | sim |
| `descricao` | texto, 1 a 500 caracteres | sim |
| `foto` | arquivo | não |
| `site` | honeypot, ver abaixo; não é campo de negócio | não (mande vazio) |

Resposta `201` (denúncia gravada):

```json
{ "id": 49, "cd_setor": "350650805000001", "duplicada": false }
```

Resposta `200` (duplicada: já existe denúncia `pendente` a até 30 m, criada há menos de 24 h; nada é gravado, a foto
também não, e o `id` é o da denúncia existente):

```json
{ "id": 47, "cd_setor": "350650805000001", "duplicada": true }
```

**Proteção contra cadastro em massa.** Ordem das checagens: validação (`422`), honeypot, duplicata (`200`), teto do
setor (`429`) e, por fim, a gravação (`201`).

- **Honeypot:** `site` é um campo escondido da tela para o morador; um bot que varre o formulário o preenche. Se
  vier preenchido, a API não grava nada e responde `201` com corpo no formato de sucesso (`duplicada: false`, `id`
  aleatório), para o bot não perceber; o log `denuncia.honeypot` registra só o IP, nunca o conteúdo. Ausente ou
  vazio é aceito (compatibilidade).
- **Duplicata:** raio e janela em `denguard.denuncias.duplicata.raio_m` (30) e `janela_horas` (24), medidos com
  `ST_DWithin` sobre `geography`. Só conta denúncia `pendente`. A checagem e a gravação rodam numa transação com
  `pg_advisory_xact_lock` por `cd_setor`, para dois envios simultâneos do mesmo ponto não gravarem duas.
- **Teto por setor:** no máximo `denguard.denuncias.teto_por_setor_hora` (10) denúncias novas por `cd_setor` por
  hora (janela fixa, contada pelo `RateLimiter`); duplicatas e rejeições não contam. Acima disso, `429` com
  `Retry-After` e o corpo `limite_taxa` da seção de erros.

- `lat`/`lon`: mesmas regras e mesmos erros de `POST /visitas`. `cd_setor` é calculado com `ST_Contains`; fora dos
  setores carregados, `422` em `lat` e em `lon`.
- `descricao`: só com espaços conta como ausente (`obrigatório`). Acima de 500 caracteres:
  `"inválido: texto com mais de 500 caracteres; esperado até 500"`. Texto fora de UTF-8 (ex.: Latin-1):
  `"inválido: texto com codificação inválida; esperado UTF-8"`.
- O servidor define `status = pendente`, `origem = cidadao` e `criado_em = now()`; nada disso vem do cliente.
- **Privacidade:** a API não pede nem guarda nome, telefone ou e-mail. Telefones e e-mails escritos na `descricao`
  são trocados por `[telefone removido]` e `[e-mail removido]` antes de gravar.
- Foto: mesmas regras da foto de foco em `POST /visitas` (conteúdo `jpeg`, `png` ou `webp`, até 5 MB, 8000 px de
  lado e 16 megapixels, recodificada sem EXIF nem GPS). Fica no disco `public` em `denuncias/<uuid>.<ext>`; `denuncias.foto_path`
  guarda o caminho. Se a gravação falhar, a foto é apagada.
- A denúncia vira `vistoriada` só por `POST /visitas` com `denuncia_id`.

## GET /denuncias?status=pendente

GeoJSON `FeatureCollection` de pontos, em ordem de `id`, coordenadas com 6 casas decimais. Serve ao painel e ao app
de campo, que precisa do `id` para informar `denuncia_id` em `POST /visitas`.

```json
{
  "type": "FeatureCollection",
  "features": [{
    "type": "Feature",
    "geometry": { "type": "Point", "coordinates": [-50.345, -21.295] },
    "properties": {
      "id": 49,
      "cd_setor": "350650805000001",
      "descricao": "Pneu com água parada no terreno",
      "status": "pendente",
      "criado_em": "2026-11-29T18:30:00Z",
      "tem_foto": true
    }
  }]
}
```

- `status=pendente` ou `status=vistoriada` filtra; sem o parâmetro, vêm todas. Outro valor: `422`
  (`"inválido: aberta; esperado pendente ou vistoriada"`).
- A foto não sai (só `tem_foto`): nenhum endpoint serve fotos por enquanto. `origem`, `visita_id` e `foto_path`
  não saem.
- `cd_setor` pode ser `null` (denúncia fora dos setores carregados, só possível na carga de dados).

## GET /plano-semana?equipes=4&setores_por_equipe=4

Gerado por template a partir da view. Sem IA.

```json
{
  "data_referencia": "2026-11-29T18:00:00Z",
  "semana": 202647,
  "agentes_por_equipe": 5,
  "alerta": { "nivel": 3, "tendencia": "subindo" },
  "urgencia": "alta",
  "equipes": [{
    "equipe": 1,
    "setores": [{
      "cd_setor": "350650805000002",
      "rotulo": "Jd Alvorada",
      "prioridade": 0.84,
      "motivos": ["risco estrutural alto (0,90)", "sem vistoria nos últimos 30 dias", "ponto cego"]
    }]
  }],
  "pontos_estrategicos_vencidos": [{ "id": 1, "nome": "Borracharia X", "cd_setor": "350650805000002", "dias_sem_vistoria": null }],
  "denuncias_pendentes": 3
}
```

- Parâmetros: `equipes` e `setores_por_equipe`, inteiros de 1 a 10 cada. Sem eles, valem os padrões de
  `config/denguard.php` (4 equipes, 4 setores por equipe). Se `equipes × setores_por_equipe` passar do número de
  setores carregados, `422` com a mesma mensagem em `equipes` e em `setores_por_equipe`:
  `"inválido: equipes 3 × setores_por_equipe 2 = 6; esperado no máximo 5 (setores carregados)"`.
- `agentes_por_equipe`: fixo em `config/denguard.php` (5), só para exibição.
- `semana`: a SE do alerta atual do município (a mesma `se` de `GET /alerta`). O plano não recebe semana: é sempre
  calculado sobre a `data_referencia` da view.
- `alerta` (`nivel`, `tendencia`, como em `GET /alerta`) e `urgencia`: nível 1 `baixa`, 2 `moderada`, 3 `alta`,
  4 `critica`. Sem alerta carregado, `semana`, `alerta` e `urgencia` vêm `null` e o plano sai assim mesmo (nada de `404`).
- **Seleção, depois divisão.** Primeiro entram na semana os `equipes × setores_por_equipe` primeiros da view
  `prioridade_setor` (ordem de `ranking`, empate por `cd_setor`). Depois eles são divididos entre as equipes por
  proximidade, para cada equipe ficar com setores vizinhos e não espalhados pela cidade (agrupamento guloso por
  semente):
  1. cada setor é reduzido a um ponto dentro dele (`ST_PointOnSurface`);
  2. o setor de melhor ranking ainda sem equipe é a semente da próxima equipe, que recebe os
     `setores_por_equipe − 1` setores livres mais próximos dela (distância equirretangular; empate de distância
     pelo ranking);
  3. repete até todos os setores escolhidos terem equipe.

  A equipe 1 fica sempre com o setor mais urgente. Dentro de cada equipe, os setores saem em ordem de `ranking`.
  Todas as equipes recebem o mesmo número de setores; a última fica com o que sobrou e pode sair mais espalhada.
- `motivos`: a coluna `motivos` da view `prioridade_setor`, como em `GET /setores`. O `/plano-semana` não recalcula
  os motivos.
- `pontos_estrategicos_vencidos`: só os pontos dos setores escolhidos na semana, ativos e sem MEI, vencidos pela
  mesma regra de `GET /pontos-estrategicos`. Do mais atrasado ao menos atrasado: nunca visitados primeiro
  (`dias_sem_vistoria: null`), depois `dias_sem_vistoria` decrescente, empate por `id`. Cada item traz o `cd_setor`
  do ponto (nunca `null`, porque só entram pontos dos setores escolhidos), para o cliente saber de que equipe ele é.
- `denuncias_pendentes`: total de denúncias `pendente` dos setores escolhidos na semana.

## Erros

```json
{ "erro": "validacao", "mensagem": "texto legível", "campos": { "lat": ["obrigatório"] } }
```

`422` validação, `404` não encontrado (`erro: "nao_encontrado"`, sem `campos`), `429` limite de taxa, `500` interno.

No `429`, com o cabeçalho `Retry-After` (segundos):

```json
{ "erro": "limite_taxa", "mensagem": "Limite de requisições excedido; tente de novo em 60 segundos." }
```

No `422`, `erro` é `validacao`, `mensagem` lista os campos com problema e cada mensagem de `campos` traz o
valor recebido e o formato esperado:

```json
{ "erro": "validacao", "mensagem": "Dados inválidos: limite.", "campos": { "limite": ["inválido: 0; esperado inteiro entre 1 e 269"] } }
```
