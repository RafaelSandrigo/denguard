#!/bin/sh
# Papel e bancos do Denguard. Roda só na primeira subida (volume vazio), como superusuário,
# depois do 10_postgis.sh da imagem postgis/postgis. Idempotente: `make db-init` / `make prod-db-init`
# o reaplicam num banco que já existe.
#
#   $POSTGRES_USER  superusuário (postgres). Só administração e criação de extensões.
#   $APP_DB_USER    papel da aplicação: dono dos bancos $APP_DB_NAME e ${APP_DB_NAME}_test,
#                   sem superusuário (não cria extensões; por isso o PostGIS é criado aqui).
set -eu

: "${POSTGRES_USER:?defina POSTGRES_USER}"
: "${APP_DB_NAME:?defina DB_DATABASE}"
: "${APP_DB_USER:?defina DB_USERNAME}"
: "${APP_DB_PASSWORD:?defina DB_PASSWORD}"

if [ "$APP_DB_USER" = "$POSTGRES_USER" ]; then
    echo "20-denguard: a aplicação não pode usar o superusuário ($POSTGRES_USER)" >&2
    exit 1
fi

run() { psql -v ON_ERROR_STOP=1 --no-psqlrc --quiet --username "$POSTGRES_USER" "$@"; }

# Papel da aplicação. A senha entra como variável do psql (nunca no texto do SQL).
run --dbname postgres -v app="$APP_DB_USER" -v app_password="$APP_DB_PASSWORD" <<'SQL'
SELECT format('CREATE ROLE %I', :'app') WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'app') \gexec
ALTER ROLE :"app" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD :'app_password';
SQL

for db in "$APP_DB_NAME" "${APP_DB_NAME}_test"; do
    run --dbname postgres -v db="$db" -v app="$APP_DB_USER" <<'SQL'
SELECT format('CREATE DATABASE %I', :'db') WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = :'db') \gexec
ALTER DATABASE :"db" OWNER TO :"app";
REVOKE CONNECT ON DATABASE :"db" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"db" TO :"app";
SQL
    run --dbname "$db" -v app="$APP_DB_USER" <<'SQL'
CREATE EXTENSION IF NOT EXISTS postgis;
SQL
done

echo "20-denguard: papel $APP_DB_USER e bancos $APP_DB_NAME e ${APP_DB_NAME}_test com PostGIS"
