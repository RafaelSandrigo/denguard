# Backend (API Laravel)

Comandos, stack e convenções: [README da raiz](../README.md) e [docs/](../docs/README.md).

## Banco de dados

A fonte da verdade do schema é [docs/db/](../docs/db/). As migrations reproduzem esses arquivos
literalmente, com `DB::statement`, para manter os tipos `geometry(..., 4326)`, os `CHECK` e os índices GIST
exatamente como estão.

| Migration | Origem |
|---|---|
| `0000_00_00_000000_create_postgis_extension` | `CREATE EXTENSION` de `01_schema.sql` |
| `2026_11_30_000001` a `000007` | Uma por tabela de `01_schema.sql`, na ordem das foreign keys: `setores`, `pontos_estrategicos`, `alertas_cidade`, `clima_previsao`, `visitas`, `focos`, `denuncias` |
| `2026_11_30_000008_create_prioridade_setor_view` | `02_view_prioridade_setor.sql` |
| `2026_11_30_000009_create_alerta_atual_view` | `04_view_alerta_atual.sql` |
| `2026_11_30_040542_add_motivos_prioridade_setor_view` | `02_view_prioridade_setor.sql` atual (coluna `motivos`); o `down` volta ao SQL da `000008` |

O Laravel roda as migrations em ordem alfabética do nome. As de cima usam o prefixo `2026_11_30_`, posterior à
data em que o `make:migration` gera os nomes hoje; uma migration nova que dependa delas precisa de um prefixo
que venha depois (por isso a `alerta_atual` é `000009`), senão roda antes das tabelas num banco vazio.

### Regras ao mudar o schema

- **Mude `docs/db/` e a migration juntos.** Tabela nova ou alterada: atualize `01_schema.sql` e crie uma
  migration nova (não edite uma migration que já rodou em produção).
- **A view `prioridade_setor` depende de `setores`, `visitas`, `pontos_estrategicos` e `denuncias`.**
  O PostgreSQL bloqueia `ALTER`/`DROP` de colunas usadas por ela. Uma migration que altere essas tabelas
  precisa, no `up`, dar `DROP VIEW prioridade_setor`, alterar a tabela e recriar a view com o SQL atual de
  `02_view_prioridade_setor.sql`; no `down`, o inverso.
- **A view `alerta_atual` depende de `alertas_cidade`.** A mesma regra vale: alterar colunas dessa tabela
  exige `DROP VIEW alerta_atual` e recriar a view com o SQL de `04_view_alerta_atual.sql`.
- **Mudou a lógica de uma view?** Atualize o SQL em `docs/db/` e crie uma migration nova com
  `CREATE OR REPLACE VIEW` (ou `DROP` + `CREATE`, se colunas mudarem de nome, tipo ou ordem).

### View `alerta_atual`

Uma linha por município: a semana epidemiológica mais recente de `alertas_cidade`, com a `tendencia` do
contrato (`GET /alerta`): `subindo` se `rt > 1` nas 2 últimas semanas, `caindo` se `rt < 1` nas 2 últimas,
senão `estavel`. A semana mais recente sempre tem `nivel` (a coluna é `NOT NULL` e o ETL da F3 descarta semanas
sem nível). Se faltar o `rt` de uma das 2 semanas (semana única ou `rt` nulo), a tendência é `estavel`. A API só
faz `SELECT * FROM alerta_atual WHERE geocode = ?`. Testes em `tests/Feature/AlertaAtualViewTest.php`.

### Extensão PostGIS

O PostGIS é criado pelo superusuário no init do container (`docker/postgres/init/20-denguard.sh`); a
aplicação conecta com um papel sem superusuário. Por isso a migration da extensão usa
`CREATE EXTENSION IF NOT EXISTS` e o `down` só remove a extensão se o usuário atual for o dono dela;
caso contrário, a extensão permanece. `migrate:fresh` apaga as tabelas e a view e mantém a extensão.

## Testes do schema

`tests/Feature/DatabaseSchemaTest.php` roda as migrations no banco `denguard_test`, insere um conjunto mínimo
de dados de Birigui e executa cada consulta `... AS falha` de `docs/db/03_testes.sql`, exigindo 0 linhas.
Consulta nova de verificação nesse arquivo entra no teste automaticamente (atualize a contagem esperada).

O arquivo é lido de `../docs/db/`: no ambiente local, `docker-compose.local.yml` monta `docs/db` em
`/var/www/docs/db`.

```bash
make test-back
```
