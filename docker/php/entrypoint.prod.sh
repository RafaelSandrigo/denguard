#!/bin/sh
# Os caches do Laravel dependem das variáveis de ambiente (env_file), que só existem em tempo de
# execução: por isso são gerados ao subir o container, e não no build da imagem.
# Sem "optimize": ele inclui view:cache, e o projeto não tem views (API + SPA).
set -eu
php artisan config:cache --no-interaction >/dev/null
php artisan route:cache --no-interaction >/dev/null
php artisan event:cache --no-interaction >/dev/null
exec "$@"
