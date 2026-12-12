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
| Carga de dados | Python 3.13 + psycopg | `docker/etl/`, `etl/` |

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
| `src/painel/` | Painel da vigilância: barra lateral (visão geral, plano da semana, denúncias), cards do alerta com popups, mapa (Leaflet, tiles do OpenStreetMap) com camadas e legenda, coluna com listas, resumos e detalhe do setor. As regras (frases, resumos, quantos itens cabem, posição da dica, FLIP) são funções puras com teste. |
| `src/mapa/` | Comum ao mapa do painel e ao minimapa da denúncia: tiles com o crédito do OpenStreetMap. |
| `src/tema/` | Cores, fontes (servidas de `public/fonts`, para funcionar sem internet) e tema claro ou escuro. O escuro vale no painel, com botão, e na página pública; as telas de campo são sempre claras. |
| `src/agente/` | Tela do agente (`/agente`), mobile-first: setor e pontos estratégicos a 200 m pelo GPS (`Localizador`), registro da visita com foto comprimida no navegador. |
| `src/denuncia/` | Tela do morador (`/denuncia`), mobile-first e anônima: localização pelo GPS, descrição curta e foto opcional, com um campo-armadilha (honeypot) escondido e aviso quando o local já tinha denúncia; reaproveita a localização e a foto de `src/agente/`. |
| `src/local/` | Localização das telas de campo: GPS com prazo (20 s, contados depois da resposta à permissão) e, quando ele falha, cai fora de Birigui ou erra, ou a pessoa não quer esperar, a escolha no mapa (toque ou setas movem o marcador; mostra o setor do ponto, sem consulta externa; só confirma dentro da cidade). |
| `src/plano/` | Saídas do plano da semana para usar fora do sistema: texto por equipe e do plano completo para o WhatsApp (funções puras, copiar ou compartilhar pelo bloco `ExportarPlano` do painel) e a versão A4 para imprimir (`/plano/imprimir?equipes=&setores_por_equipe=`), que abre a impressão depois de carregar os dados e as fontes. Os pontos vencidos já vêm do plano com o `cd_setor`, então caem na equipe certa; o `/pontos-estrategicos` só completa o endereço (pelo `id`), e sem ele o ponto sai sem endereço. |
| `src/sobre/` | Página pública do projeto, na raiz do site (`/`; o `/sobre` continua valendo): o que o Denguard faz, para quem, como calcula a prioridade, fontes e privacidade. Não chama a API. |
| `src/marca/` | Logo oficial, comum às quatro telas: componente `Logo` e PNGs em versão clara e escura, completa e só o escudo. Favicon, `apple-touch-icon`, ícones do `manifest.webmanifest` e `og-image.png` ficam em `public/`, gerados a partir do escudo e da logo. |
| `src/mocks/` | Respostas falsas no formato do `CONTRATO_API.md`, servidas pelo `MockHttpClient` com `?mock` na URL (plano B da gravação). |
| `src/main.tsx` | Ponto de composição: cria as dependências concretas e escolhe a tela pelo caminho (`/painel`, `/agente`, `/denuncia`, `/plano/imprimir` ou, na raiz e no resto, a página pública; regra em `src/rotas.ts`). |
| `src/App.tsx` | Componente raiz do painel. |
| `public/robots.txt`, `sitemap.xml`, `llms.txt` | Arquivos para buscadores e robôs de IA. O `llms.txt` resume a página pública: mudou o texto de `src/sobre/`, confira se ele continua certo. |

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

## Carga de dados (ETL)

Os dados de setores, pontos estratégicos, alertas, clima e a simulação de campo são gerados fora do deploy, pelo
ETL em `etl/` (cada fase tem seu README), e versionados em `etl/*/saida`. O deploy só carrega esses arquivos no
banco, num container próprio (`etl`, perfil `ops`, fora do `make up`):

```bash
make dados-carregar        # local: imagem do código atual, banco do docker-compose.local.yml
make prod-dados-carregar   # produção: imagem do commit do último make prod-release (.release)
```

- **Ordem.** `etl/carregar.sh` roda os `carregar.py` em F1 → F2 → F3 → F4 e para no primeiro erro: os pontos da
  F2 apontam para os setores da F1, e as visitas da F4 para setores e pontos já carregados.
- **Idempotente.** F1 a F3 fazem upsert pela chave natural; a F2 desativa os pontos que saíram do CSV; a F4
  apaga e regrava só as linhas com `origem = 'simulado'`. Rodar de novo não duplica nada.
- **Pré-requisito.** Tabelas e views criadas (`make migrate`, ou o `make prod-release`).
- **Imagem enxuta.** `python:3.13-slim` com `etl/requirements-carga.txt` (só `psycopg`). O `etl/requirements.txt`
  (geopandas, pandas, matplotlib) serve para gerar os dados, não para carregar. A imagem recebe só os
  `carregar.py`, os módulos que eles importam e as saídas versionadas (lista em
  `docker/etl/Dockerfile.dockerignore`); arquivos locais fora do Git, como os CSVs da F2 com CNPJ, não entram.
- **Conexão.** `DATABASE_URL` é montada no Compose com `DB_USERNAME`, `DB_PASSWORD` e `DB_DATABASE` do
  `.env.local`/`.env`, com host `postgres`. Nenhuma fase precisa do `F2_ID_SEGREDO` (só o `montar_csv.py`, que gera
  o CSV da F2).

## Endpoints atuais

| Método | Caminho | Descrição |
|---|---|---|
| GET | `/up` | Health check do Laravel. |
| GET | `/api/v1/health` | Estado da API, banco conectado e versão do PostGIS. |
| GET | `/api/v1/user` | Usuário autenticado (Sanctum). |
| GET | `/api/v1/setores` | Setores em GeoJSON com as colunas da view `prioridade_setor`. |
| GET | `/api/v1/ranking` | Setores mais prioritários, sem geometria (`?limite=`, padrão 10). |
| GET | `/api/v1/pontos-cegos` | Setores com risco alto e pouca cobertura, do maior risco ao menor. |
| GET | `/api/v1/pontos-estrategicos` | Pontos estratégicos sem MEI em GeoJSON, com a situação de vistoria (`?vencidos=`). |
| GET | `/api/v1/alerta` | Alerta InfoDengue mais recente de Birigui, histórico de 12 semanas e previsão do tempo. |
| POST | `/api/v1/visitas` | Registra visita de campo com focos e fotos (sem EXIF); devolve ranking e prioridade do setor. |

Os endpoints de domínio a implementar estão em [docs/db/CONTRATO_API.md](db/CONTRATO_API.md).
