# Melhorias identificadas

Backlog de melhorias percebidas durante o desenvolvimento e que não entraram na entrega da vez.

**Como registrar:** adicione uma linha na tabela no mesmo commit em que a melhoria foi percebida.
Use o próximo ID livre. Ao concluir, mova a linha para "Concluídas" com o commit ou PR.

| Campo | Conteúdo |
|---|---|
| Problema | O que está errado ou falta, em uma frase. |
| Proposta | O que fazer, em uma frase. |
| Origem | Onde foi percebida (arquivo, PR, issue). |

## Pendentes

| ID | Problema | Proposta | Origem |
|---|---|---|---|
| M1 | O projeto não tem licença declarada; sem ela, não é open source de fato. | Escolher a licença (ex.: MIT) e adicionar `LICENSE`. | Base do projeto |
| M2 | Não há CI: o `make check` só roda na máquina de quem lembra. | Workflow do GitHub Actions rodando lint e testes em cada PR. | Base do projeto |
| M3 | A CSP de produção libera `img-src https:` inteiro, por causa dos tiles de mapa ainda não escolhidos. | Restringir aos domínios do provedor de tiles quando ele for definido. | `docker/web/templates/default.conf.template` |
| M4 | O fluxo de autenticação da SPA não está definido (Sanctum instalado, sem login). | Decidir entre sessão SPA (cookie) e token; registrar em ADR. | Base do projeto |
| M5 | Não há camada para tipos espaciais no Eloquent (casts de `geography`/`geometry`). | Criar um cast/value object `Coordinates` do projeto, atrás de uma interface, antes da primeira tabela espacial. | Base do projeto |
| M6 | O frontend não tem roteamento nem cache de dados do servidor. | Adotar React Router e TanStack Query quando surgirem as primeiras telas. | Base do projeto |
| M7 | Não há testes de componentes React. | Adicionar jsdom + Testing Library ao Vitest. | Base do projeto |
| M8 | O healthcheck do Postgres usa `pg_isready` pelo socket e pode ficar "healthy" durante os scripts de init. | Checar por TCP (`-h 127.0.0.1`) para só liberar a aplicação depois do init. | `docker-compose*.yml` |
| M9 | Não há análise estática no backend. | Adicionar Larastan ao `make lint`. | Base do projeto |
| M12 | `denuncias` usa `criado_em`, enquanto as demais tabelas usam `created_at`; os timestamps do Eloquent vão precisar de configuração própria nesse model. | Padronizar para `created_at` em `docs/db/01_schema.sql` e numa migration nova, ou declarar `CREATED_AT = 'criado_em'` no model. | `docs/db/01_schema.sql` |
| M13 | As migrations repetem o SQL de `docs/db/`; os dois podem divergir sem que nada avise. | Teste que compara o schema migrado (`pg_dump --schema-only`) com o resultado de aplicar `docs/db/`. | `database/migrations` |
| M14 | No Windows, `docker/postgres/init/20-denguard.sh` vem com CRLF; o init do Postgres local falha (`/bin/sh^M: bad interpreter`) e o usuário `denguard` não é criado. | Adicionar `.gitattributes` com `*.sh text eol=lf`. | `docker/postgres/init/20-denguard.sh` |
| M15 | A maioria dos pontos estratégicos tem precisão de rua (Nominatim); em avenida longa o ponto pode cair no setor censitário vizinho. | Geocodificar pelo CNEFE 2022 do IBGE, que traz coordenada por endereço. | `etl/f2-cnpj/geocodificar.py` |
| M16 | Os scripts da F2 não têm anotações de tipo. | Adicionar type hints e checagem com mypy. | `etl/f2-cnpj/` |
| M17 | O `geocodificar.py` chama o Nominatim direto e não dá para testar sem rede. | Isolar o cliente atrás de uma interface e usar um fake nos testes, como na F3. | `etl/f2-cnpj/geocodificar.py` |
| M18 | Os scripts da F2 usam `print` em vez de log estruturado. | Trocar por log em JSON, no padrão de `docs/convencoes.md`. | `etl/f2-cnpj/` |
| M29 | O mapa usa os tiles oficiais do OpenStreetMap, que o `00_PLANO.md` desaconselha para a demo; a Carto, sugerida no plano, passou a exigir chave. | Avaliar um provedor com plano gratuito liberado por domínio (ex.: Stadia) e, com o provedor definido, fechar o `img-src` da CSP (M3). | `frontend/src/painel/MapaSetores.tsx` |
| M30 | A view `prioridade_setor` conta os pontos estratégicos de MEI em `pe_total`/`pe_vencidos`, mas a API esconde os MEI em `/pontos-estrategicos` e no `/plano-semana`: o painel diz "4 PEs vencidos" num setor e nenhum aparece no mapa nem no plano. | Filtrar `NOT p.mei` também na view (o MEI fica de fora por privacidade, então não deveria pesar na prioridade), com migration recriando a view. | `docs/db/02_view_prioridade_setor.sql` |

## Concluídas

| ID | Melhoria | Commit/PR |
|---|---|---|
| M10 | Migrations do schema e da view a partir de `docs/db/`, com teste das verificações de `03_testes.sql`. | este commit |
| M11 | `doc/db/` movido para `docs/db/`. | este commit |
| M31 | O frontend recalculava os motivos do setor; agora exibe a coluna `motivos` da view, que a F5 repassa (`e22a0ca`). | `3483685` |
| M32 | O `/plano-semana` mandava a mesma equipe de uma ponta a outra da cidade (round-robin); agora divide os setores por proximidade. | `dc3db08` (`feat/f5-api`) |
| M33 | O front usava o `ClienteHibrido` (API em parte, mock no resto); com todos os endpoints na F5, fala só com a API, e o mock fica para o `?mock`. | este commit |
