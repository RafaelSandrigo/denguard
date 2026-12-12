<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="frontend/src/marca/denguard-logo-escuro.webp">
    <img src="frontend/src/marca/denguard-logo-claro.webp" alt="Denguard · Vigilância &amp; Planejamento · Sistema de Controle de Endemias" width="239">
  </picture>
</p>

# Denguard

API Laravel 13 (PHP 8.5) + SPA React/TypeScript (Vite), com PostgreSQL 17 + PostGIS 3.5.

Produção: https://denguard.sandrigo.com.br · **Documentação:** [docs/](docs/README.md) · **Como contribuir:** [CONTRIBUTING.md](CONTRIBUTING.md)

```
denguard/
├── backend/                  # API Laravel (rotas em /api/v1)
├── frontend/                 # SPA React + TypeScript (Vite)
├── docker/
│   ├── php/                  # imagem PHP (targets dev e prod)
│   ├── web/                  # nginx: templates/ (produção) e local/ (proxy para o Vite)
│   ├── etl/                  # imagem Python enxuta da carga de dados (make dados-carregar)
│   └── postgres/init/        # papel da aplicação, bancos e extensão PostGIS
├── etl/                      # ETL F1-F4: gera e carrega setores, pontos, alertas e simulação
├── docker-compose.yml        # PRODUÇÃO (Traefik, projeto "denguard")
├── docker-compose.local.yml  # LOCAL (portas no localhost, projeto "denguard-local")
└── Makefile                  # make help
```

Só é preciso **Docker** (com o plugin `compose`) e **make**. PHP, Composer e Node rodam nos containers.

## Ambiente local

```bash
make setup   # cria .env.local, constrói a imagem, instala dependências, gera APP_KEY e roda migrations
make up      # sobe tudo
```

| O quê                 | Onde                                   |
|-----------------------|----------------------------------------|
| SPA + API             | http://localhost:8080 (painel em `/painel`, API em `/api/v1`) |
| Mailpit (e-mails)     | http://localhost:8025                  |
| PostgreSQL + PostGIS  | `localhost:5433`, banco/usuário/senha `denguard` |

As portas ficam no `.env.local` (`LOCAL_HTTP_PORT`, `LOCAL_DB_PORT`, `LOCAL_MAIL_PORT`). Depois de alterar
o `.env.local`, rode `make restart`.

O nginx local encaminha `/api`, `/sanctum` e `/up` ao php-fpm e o resto ao servidor do Vite (com HMR).
Se o HMR não perceber as alterações (WSL, NTFS), use `CHOKIDAR_USEPOLLING=true` no `.env.local`.

### Dia a dia

```bash
make help                                # todos os comandos
make artisan c="make:model Visita -m"    # artisan
make composer c="require pacote"         # composer
make npm c="install leaflet"             # npm (frontend)
make migrate                             # migrations
make dados-carregar                      # carrega os dados do ETL (F1 → F4) no banco local
make fresh                               # recria o banco local com seeders (apaga os dados locais)
make test                                # testes do backend (PHPUnit) e do frontend (Vitest)
make check                               # lint + testes (antes de cada commit)
make format                              # Pint + Prettier
make psql                                # psql no banco local
make logs s=app                          # logs de um serviço
```

Os testes rodam no banco `denguard_test` (forçado pelo `phpunit.xml`); o `tests/TestCase.php` interrompe
qualquer teste que tente rodar em outro banco.

### PostGIS

A extensão vem instalada nos bancos `denguard` e `denguard_test`; `GET /api/v1/health` mostra a versão.
Convenções espaciais em [docs/arquitetura.md](docs/arquitetura.md#dados-geoespaciais); modelo de dados e
contrato da API em [docs/db/](docs/db/).

## Produção

A stack de produção espera um Traefik já em execução na rede Docker externa `prod-network` (TLS terminado
antes dele). Só o `denguard-web` entra nessa rede, sem `ports:`; banco, Redis e php-fpm ficam numa rede
interna sem saída para a internet.

Primeira instalação:

```bash
make prod-env              # cria o .env com APP_KEY e senhas aleatórias (revise o e-mail)
make prod-release          # imagens do commit atual, migrations e stack no ar
make prod-dados-carregar   # carrega os dados do ETL (F1 → F4) do commit no ar
```

Depois de um release que muda os dados em `etl/*/saida`, rode de novo o `make prod-dados-carregar`
([docs/arquitetura.md](docs/arquitetura.md#carga-de-dados-etl)).

Deploy de uma nova versão: faça commit e rode `make prod-release` (ou `make prod-release REF=origin/main`).
As imagens são geradas de um `git archive` do commit, então alterações sem commit nunca vão para produção.

```bash
make prod-ps
make prod-logs s=app
make prod-artisan c="about"
make prod-migrate
```

## Licença

[MIT](LICENSE). Dados de terceiros mantêm as licenças das fontes: IBGE, Receita Federal, InfoDengue,
Open-Meteo e OpenStreetMap (ODbL).
