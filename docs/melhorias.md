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
| M10 | O schema de `doc/db/` ainda não tem migrations; o banco local não tem as tabelas do domínio. | Converter `01_schema.sql` e `02_view_prioridade_setor.sql` em migrations e `03_testes.sql` em testes PHPUnit. | `doc/db/` |
| M11 | A documentação está em duas pastas, `doc/` e `docs/`. | Mover `doc/db/` para `docs/db/` e ajustar os links. | `doc/db/` |

## Concluídas

| ID | Melhoria | Commit/PR |
|---|---|---|
