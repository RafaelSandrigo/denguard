# Arquitetura

## Visão geral

```
navegador ──► nginx ──┬── /api, /sanctum, /up ──► php-fpm (Laravel) ──► PostgreSQL + PostGIS
                      │                                    └──────────► Redis (cache, fila, sessão)
                      └── resto ──► SPA React (build estático; Vite com HMR no ambiente local)
```

- **Mesma origem.** A SPA e a API respondem no mesmo domínio; não há CORS. A SPA chama caminhos relativos
  (`/api/v1/...`).
- **API versionada.** Todas as rotas de negócio ficam em `backend/routes/api.php`, no grupo `v1`.
- **Fila e agendador.** Trabalhos lentos vão para a fila Redis (container `queue`); tarefas periódicas,
  para `backend/routes/console.php` (container `scheduler` em produção).

## Componentes

| Componente | Tecnologia | Onde |
|---|---|---|
| API | Laravel 13, PHP 8.5, Sanctum | `backend/` |
| SPA | React 19, TypeScript, Vite | `frontend/` |
| Banco | PostgreSQL 17 + PostGIS 3.5 | `docker/postgres/` |
| Cache, fila, sessão | Redis 8 | — |
| Servidor web | nginx | `docker/web/` |
| E-mail local | Mailpit | — |

## Backend (`backend/`)

Segue a estrutura padrão do Laravel. Camadas e responsabilidades:

| Camada | Pasta | Responsabilidade |
|---|---|---|
| Rotas | `routes/api.php` | Mapear URL para controller. Nada de lógica. |
| Controllers | `app/Http/Controllers` | Receber a requisição, delegar, devolver a resposta. Finos. |
| Validação | `app/Http/Requests` | Form Requests: regras de entrada e autorização da requisição. |
| Respostas | `app/Http/Resources` | API Resources: formato JSON público. |
| Casos de uso | `app/Actions` | Uma classe por operação de negócio (`RegisterVisita`). |
| Domínio | `app/Models` | Eloquent: relações, casts, escopos. Sem regras de fluxo. |
| Integrações | `app/Services/<Integração>` | Interface do projeto + implementação que envolve a biblioteca/API externa. |

As pastas `Requests`, `Resources`, `Actions` e `Services` são criadas quando o primeiro arquivo surgir.
Interfaces são registradas no container em `app/Providers/AppServiceProvider.php`.

### Modelo de dados e contrato da API

[docs/db/](db/) é a referência do domínio:

| Arquivo | Conteúdo |
|---|---|
| `01_schema.sql` | Tabelas: `setores`, `pontos_estrategicos`, `alertas_cidade`, `clima_previsao`, `visitas`, `focos`, `denuncias`. |
| `02_view_prioridade_setor.sql` | View `prioridade_setor`: componentes de risco, prioridade e ranking por setor. |
| `03_testes.sql` | Consultas de sanidade da view (cada linha retornada é uma falha). |
| `04_view_alerta_atual.sql` | View `alerta_atual`: semana mais recente de alerta por município, com a tendência. |
| `CONTRATO_API.md` | Endpoints `/api/v1` (`/alerta`, `/setores`, `/ranking`, `/visitas`, `/denuncias`, `/plano-semana`...), enums e erros. |

As migrations do Laravel reproduzem esses SQLs literalmente (`DB::statement`), e
`tests/Feature/DatabaseSchemaTest.php` roda as verificações de `03_testes.sql`. Mudou o schema, a view ou o
contrato? Atualize `docs/db/` no mesmo commit; regras em [backend/README.md](../backend/README.md).

### Dados geoespaciais

- O PostGIS é instalado pelo superusuário em `docker/postgres/init/20-denguard.sh`, nos bancos `denguard` e
  `denguard_test`. A aplicação conecta com um papel sem superusuário, dono dos dois bancos.
- Coordenadas em WGS 84 (SRID 4326), colunas `geom` do tipo `geometry`, com índice GIST. Na API, GeoJSON
  com `[lon, lat]`:

  ```php
  $table->geometry('geom', subtype: 'point', srid: 4326);
  $table->spatialIndex('geom');
  ```

- Distâncias em metros: converta para `geography` na consulta (`ST_DWithin(geom::geography, ...)`).

- Consultas espaciais (`ST_DWithin`, `ST_Contains`...) ficam em escopos do model ou em classes de consulta,
  nunca espalhadas em controllers.

## Frontend (`frontend/`)

| Pasta | Responsabilidade |
|---|---|
| `src/api/` | Acesso à API: `HttpClient` (interface) e uma função por endpoint (`fetchHealthStatus`). |
| `src/test/` | Fakes nomeados para os testes (`FakeHttpClient`). |
| `src/painel/` | Painel da vigilância: faixa de alerta, mapa (Leaflet, tiles do OpenStreetMap) com as camadas de pontos estratégicos e de denúncias pendentes, que ligam e desligam, e funções puras de cor e formato. |
| `src/agente/` | Tela do agente (`/agente`), mobile-first: setor e pontos estratégicos a 200 m pelo GPS (`Localizador`), registro da visita com foto comprimida no navegador. |
| `src/denuncia/` | Tela do morador (`/denuncia`), mobile-first e anônima: localização pelo GPS, descrição curta e foto opcional; reaproveita a localização e a foto de `src/agente/`. |
| `src/mocks/` | Respostas falsas no formato do `CONTRATO_API.md`, servidas pelo `MockHttpClient` com `?mock` na URL (plano B da gravação). |
| `src/main.tsx` | Ponto de composição: cria as dependências concretas e escolhe a tela pelo caminho (`/agente`, `/denuncia` ou painel). |
| `src/App.tsx` | Componente raiz do painel. |

`main.tsx` injeta o `FetchHttpClient`, que fala com a API em `/api/v1`. Com `?mock` na URL, injeta o
`MockHttpClient`, que responde com os dados de `src/mocks/` no mesmo formato: é o plano B para a gravação se a API
cair. Os JSONs do mock são carregados sob demanda, então sem `?mock` nem são baixados. Nenhum componente muda,
porque os dois implementam o mesmo `HttpClient`. Os motivos de cada setor vêm prontos da view (`motivos`); o front
só exibe.

Componentes não chamam `fetch` direto: recebem um `HttpClient` e usam as funções de `src/api/`.
Testes ficam ao lado do arquivo testado (`healthApi.test.ts`).

## Ambientes

| | Local | Produção |
|---|---|---|
| Compose | `docker-compose.local.yml` (projeto `denguard-local`) | `docker-compose.yml` (projeto `denguard`) |
| Configuração | `.env.local` (de `.env.local.example`) | `.env` (de `.env.example`) |
| Código | bind mount (`backend/`, `frontend/`) | embutido nas imagens, gerado de um commit |
| Frontend | Vite dev server com HMR | build estático servido pelo nginx |
| Acesso | `localhost:8080` | domínio público, por proxy reverso |

A configuração chega aos containers por variáveis de ambiente (`env_file`); o Laravel não lê `backend/.env`.

## Endpoints atuais

| Método | Caminho | Descrição |
|---|---|---|
| GET | `/up` | Health check do Laravel. |
| GET | `/api/v1/health` | Estado da API, banco conectado e versão do PostGIS. |
| GET | `/api/v1/user` | Usuário autenticado (Sanctum). |

Os endpoints de domínio a implementar estão em [docs/db/CONTRATO_API.md](db/CONTRATO_API.md).
