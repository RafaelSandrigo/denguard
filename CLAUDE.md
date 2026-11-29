# Denguard — instruções para agentes

Projeto open source (hackathon). Leia [docs/README.md](docs/README.md) antes de começar. Fontes da verdade:

| Assunto | Arquivo |
|---|---|
| Stack, camadas, fluxo de uma requisição | [docs/arquitetura.md](docs/arquitetura.md) |
| Modelo de dados (SQL) e contrato da API | [docs/db/](docs/db/) |
| Regras de código, testes, comentários, logs | [docs/convencoes.md](docs/convencoes.md) |
| Decisões de arquitetura (ADRs) | [docs/adr/](docs/adr/) |
| Melhorias identificadas (backlog) | [docs/melhorias.md](docs/melhorias.md) |

## Stack em uma linha

API Laravel 13 (PHP 8.5) em `backend/` + SPA React 19/TypeScript (Vite) em `frontend/` + PostgreSQL 17
com PostGIS 3.5 + Redis, tudo em Docker. A SPA chama a API na mesma origem (`/api/v1`).

## Como executar

Tudo pelo `Makefile`, dentro dos containers (o host não precisa de PHP nem Node). `make help` lista tudo.

```bash
make setup        # primeira vez
make up           # http://localhost:8080 (SPA + API), Mailpit em :8025, Postgres em :5433
make check        # lint + todos os testes: precisa passar antes de qualquer commit
make test         # testes do backend (PHPUnit, banco denguard_test) e do frontend (Vitest)
make format       # Pint + Prettier
make artisan c="make:model Visita -m"
make composer c="require pacote"
make npm c="install pacote"
```

Use só os alvos locais. Os alvos `prod-*` são do mantenedor; não os execute.

## Regras inegociáveis (detalhes em docs/convencoes.md)

- Clean Code, SOLID, KISS. Siga a convenção do Laravel e do React/Vite.
- Funções de 4 a 20 linhas; arquivos abaixo de 500; uma responsabilidade por módulo.
- Nomes específicos (nada de `data`, `handler`, `Manager`); tipos explícitos (sem `any`, sem `mixed` sem motivo).
- Early return, no máximo 2 níveis de indentação. Sem duplicação.
- Exceções com o valor recebido e o formato esperado.
- Dependências injetadas por construtor/parâmetro; bibliotecas de terceiros atrás de uma interface do projeto.
- Toda função nova tem teste; todo bug corrigido tem teste de regressão escrito antes da correção.
  I/O externo é substituído por fakes nomeados (`FakeHttpClient`), não stubs inline.
- Comentários dizem o porquê. Não apague comentários existentes ao refatorar.
  Funções públicas têm docblock com a intenção e um exemplo de uso.
- Logs em JSON estruturado.
- Domínio (tabelas, colunas, rotas, campos JSON, models) em pt-BR como em `docs/db/`; o resto do código em
  inglês; documentação, mensagens de commit e textos da UI em pt-BR.
- A documentação muda no mesmo commit que o código. Melhoria percebida e fora do escopo atual vai para
  `docs/melhorias.md` no mesmo commit.

## Armadilhas conhecidas

- Os containers recebem a configuração por variáveis de ambiente (`.env.local`), não por `backend/.env`.
  Depois de alterar o `.env.local`, rode `make restart`.
- Os testes do backend nunca rodam fora de um banco `*_test` (trava em `backend/tests/TestCase.php`).
  Não remova a trava nem os `<server ... force="true">` do `phpunit.xml`.
- O papel do banco usado pela aplicação não é superusuário: extensões do Postgres são criadas em
  `docker/postgres/init/20-denguard.sh`; a migration só as garante com `IF NOT EXISTS`.
- Schema e view vêm de `docs/db/`, por `DB::statement`. Alterar tabela usada pela view `prioridade_setor`
  exige recriar a view na mesma migration: regras em [backend/README.md](backend/README.md).
