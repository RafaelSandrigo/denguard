# Denguard — comandos do projeto (make help).
#
#   Local (padrão):  make setup, make up, make test...  -> docker-compose.local.yml (projeto denguard-local)
#   Produção:        make prod-*                        -> docker-compose.yml (projeto denguard, Traefik)
#
# Tudo roda dentro dos containers: não é preciso PHP, Composer nem Node no host.
# Os alvos de produção atuam só no projeto compose "denguard".

# --- Local ---------------------------------------------------------------------
export LOCAL_UID := $(shell id -u)
export LOCAL_GID := $(shell id -g)
LOCAL   := docker compose -f docker-compose.local.yml --env-file .env.local
PHP     := $(LOCAL) run --rm -T --no-deps app
NODE    := $(LOCAL) run --rm -T --no-deps vite
# Lê uma variável do .env.local (ex.: $(call local_var,LOCAL_HTTP_PORT)).
local_var = $$(grep -E '^$(1)=' .env.local | cut -d= -f2)

# --- Produção ------------------------------------------------------------------
PROD    := docker compose -f docker-compose.yml
# Commit que o "make prod-release" coloca no ar.
REF     ?= HEAD

.DEFAULT_GOAL := help
.PHONY: help setup up down restart ps logs build sh artisan composer npm migrate fresh seed \
        test test-back test-front lint format check psql db-init dados-carregar \
        prod-env prod-release prod-up prod-down prod-restart prod-ps prod-logs prod-sh prod-artisan \
        prod-migrate prod-psql prod-db-init prod-dados-carregar

help: ## Lista os comandos
	@echo "Local:"
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | grep -v '^prod-' | awk -F':.*## ' '{printf "  %-14s %s\n", $$1, $$2}'
	@echo "Produção:"
	@grep -E '^prod-[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-14s %s\n", $$1, $$2}'

# ==============================================================================
# Local
# ==============================================================================

.env.local:
	cp .env.local.example .env.local

setup: .env.local ## Primeira instalação local: .env.local, imagem, dependências, APP_KEY e migrations
	$(LOCAL) build app
	$(PHP) composer install
	$(NODE) npm ci
	@grep -q '^APP_KEY=base64:' .env.local || { \
		key=$$($(PHP) php artisan key:generate --show --no-ansi | tr -d '\r'); \
		sed -i "s#^APP_KEY=.*#APP_KEY=$$key#" .env.local; echo "APP_KEY gerada em .env.local"; }
	$(LOCAL) up -d --wait postgres redis
	$(LOCAL) run --rm -T app php artisan migrate --no-interaction
	@echo "Pronto: make up e acesse http://localhost:$(call local_var,LOCAL_HTTP_PORT)"

up: .env.local ## Sobe o ambiente local
	$(LOCAL) up -d
	@echo "SPA + API: http://localhost:$(call local_var,LOCAL_HTTP_PORT)"
	@echo "Mailpit:   http://localhost:$(call local_var,LOCAL_MAIL_PORT)"

down: ## Para o ambiente local (preserva o banco)
	$(LOCAL) down

restart: ## Recria os containers locais (necessário após alterar o .env.local)
	$(LOCAL) up -d --force-recreate

ps: ## Estado dos containers locais
	$(LOCAL) ps

logs: ## Logs locais (ex.: make logs s=app)
	$(LOCAL) logs -f --tail=100 $(s)

build: ## Reconstrói a imagem PHP local
	$(LOCAL) build app

sh: ## Shell no container PHP local
	$(LOCAL) exec app sh

artisan: ## php artisan (ex.: make artisan c="make:model Visita -m")
	$(LOCAL) run --rm app php artisan $(c)

composer: ## composer (ex.: make composer c="require pacote")
	$(PHP) composer $(c)

npm: ## npm no frontend (ex.: make npm c="install leaflet")
	$(NODE) npm $(c)

migrate: ## Executa as migrations no banco local
	$(LOCAL) run --rm -T app php artisan migrate --no-interaction

fresh: ## Recria o banco local do zero com seeders (APAGA os dados locais)
	$(LOCAL) run --rm -T app php artisan migrate:fresh --seed --no-interaction

seed: ## Roda os seeders no banco local
	$(LOCAL) run --rm -T app php artisan db:seed --no-interaction

test: test-back test-front ## Todos os testes

test-back: ## Testes do backend (banco denguard_test)
	$(LOCAL) run --rm -T app php artisan test

test-front: ## Testes do frontend (Vitest) + typecheck
	$(NODE) sh -c 'npm test && npm run typecheck'

lint: ## Checagem de formatação e lint (Pint, Prettier, oxlint)
	$(PHP) ./vendor/bin/pint --test
	$(NODE) sh -c 'npm run format:check && npm run lint'

format: ## Formata o código (Pint no backend, Prettier no frontend)
	$(PHP) ./vendor/bin/pint
	$(NODE) npm run format

check: lint test ## Tudo que precisa passar antes de abrir um PR

psql: ## psql no banco local
	$(LOCAL) exec postgres sh -c 'psql -U postgres -d "$$APP_DB_NAME"'

db-init: ## Reaplica papel, bancos e PostGIS no banco local (idempotente)
	$(LOCAL) exec -T postgres sh /docker-entrypoint-initdb.d/20-denguard.sh

dados-carregar: .env.local ## Carrega no banco local os dados do ETL, F1 -> F4 (idempotente; migrate antes)
	$(LOCAL) run --rm --build -T etl

# ==============================================================================
# Produção (atrás de Traefik; https://denguard.sandrigo.com.br)
# ==============================================================================

prod-env: ## Cria o .env de produção a partir do .env.example, com APP_KEY e senhas aleatórias
	@test ! -f .env || { echo "prod-env: .env já existe; nada foi alterado"; exit 1; }
	cp .env.example .env
	@chmod 600 .env
	@sed -i "s#^APP_KEY=.*#APP_KEY=base64:$$(openssl rand -base64 32)#" .env
	@sed -i "s#^DB_PASSWORD=.*#DB_PASSWORD=$$(openssl rand -hex 24)#" .env
	@sed -i "s#^DB_ROOT_PASSWORD=.*#DB_ROOT_PASSWORD=$$(openssl rand -hex 24)#" .env
	@sed -i "s#^REDIS_PASSWORD=.*#REDIS_PASSWORD=$$(openssl rand -hex 24)#" .env
	@echo "prod-env: .env criado (revise as configurações de e-mail)"

prod-release: ## Deploy: imagens do commit REF (padrão HEAD), migrations e troca dos containers
	@test -f .env || { echo "prod-release: crie o .env (make prod-env)"; exit 1; }
	@git rev-parse --verify --quiet "$(REF)^{commit}" >/dev/null || { echo "prod-release: ref inválida: $(REF)"; exit 1; }
	@# A orquestração (este Makefile, o compose e o init do banco) vem da árvore de trabalho: precisa ser a do commit.
	@git diff --quiet "$(REF)" -- docker-compose.yml Makefile docker/postgres || { echo "prod-release: docker-compose.yml, Makefile ou docker/postgres diferem de $(REF); faça commit"; exit 1; }
	rm -rf ./.release && mkdir ./.release && git archive "$(REF)" | tar -x -C ./.release
	$(PROD) build app denguard-web
	@# Migrations com a imagem nova antes da troca: se falharem, a versão atual continua no ar.
	$(PROD) up -d --wait postgres redis
	$(PROD) run --rm -T migrate
	$(PROD) up -d --wait --remove-orphans
	@echo "prod-release: $$(git rev-parse --short "$(REF)") no ar em https://$$(grep -E '^APP_DOMAIN=' .env | cut -d= -f2)"

prod-up: ## Sobe a stack de produção com as imagens do último release
	$(PROD) up -d --wait

prod-down: ## Para a stack de produção (preserva os volumes/dados)
	$(PROD) down

prod-restart: ## Recria os containers de produção (necessário após alterar o .env)
	$(PROD) up -d --force-recreate --wait

prod-ps: ## Estado dos containers de produção
	$(PROD) ps

prod-logs: ## Logs de produção (ex.: make prod-logs s=app)
	$(PROD) logs -f --tail=100 $(s)

prod-sh: ## Shell no container da aplicação em produção
	$(PROD) exec app sh

prod-artisan: ## php artisan em produção (ex.: make prod-artisan c="about")
	$(PROD) exec -T app php artisan $(c)

prod-migrate: ## Executa as migrations em produção
	$(PROD) run --rm -T migrate

prod-psql: ## psql no banco de produção (superusuário, pelo socket do container)
	$(PROD) exec postgres sh -c 'psql -U postgres -d "$$APP_DB_NAME"'

prod-db-init: ## Reaplica papel, bancos e PostGIS em produção (idempotente)
	$(PROD) exec -T postgres sh /docker-entrypoint-initdb.d/20-denguard.sh

prod-dados-carregar: ## Carrega em produção os dados do ETL do último release, F1 -> F4 (idempotente)
	@test -d .release || { echo "prod-dados-carregar: rode make prod-release antes"; exit 1; }
	$(PROD) build etl
	$(PROD) run --rm -T etl
