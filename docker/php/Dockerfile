# Imagem PHP do Denguard.
#   - target "prod" (app, queue, scheduler e migrate): o código do commit embutido, sem dependências de dev.
#     Contexto: a raiz de um "git archive" do commit (make prod-release), com CONFIG_DIR=docker/php.
#   - target "dev" (ambiente local): o código entra por bind mount. Contexto: docker/php.
# O caminho dos arquivos de configuração muda com o contexto, por isso o ARG (redeclarado em cada estágio).
ARG CONFIG_DIR=.

FROM php:8.5.12-fpm-alpine AS base
ARG CONFIG_DIR

# O opcache já vem embutido no PHP 8.5.
# gd recodifica as fotos enviadas (descarta EXIF e GPS); exif lê a orientação antes do descarte.
RUN apk add --no-cache icu-libs libpq libzip libjpeg-turbo libpng libwebp \
    && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS icu-dev postgresql-dev libzip-dev linux-headers \
        libjpeg-turbo-dev libpng-dev libwebp-dev \
    && docker-php-ext-configure gd --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" intl pdo_pgsql pcntl zip bcmath gd exif \
    && pecl install redis \
    && docker-php-ext-enable redis \
    && apk del .build-deps \
    && rm -rf /tmp/pear

COPY ${CONFIG_DIR}/php.ini /usr/local/etc/php/conf.d/zz-denguard.ini

ENV COMPOSER_HOME=/tmp/composer \
    COMPOSER_NO_INTERACTION=1

WORKDIR /var/www/html

# Desenvolvimento: composer e dependências de dev; o código vem por bind mount.
FROM base AS dev
ARG CONFIG_DIR
COPY --from=composer:2.8 /usr/bin/composer /usr/bin/composer
COPY ${CONFIG_DIR}/php.dev.ini /usr/local/etc/php/conf.d/zz-denguard-dev.ini

# Produção: dependências instaladas antes do código (cache das camadas entre deploys).
FROM base AS prod
ARG CONFIG_DIR
COPY --from=composer:2.8 /usr/bin/composer /usr/local/bin/composer
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --prefer-dist --no-progress --no-scripts --no-autoloader

COPY backend/ ./
# O código fica com dono root: o php-fpm (www-data) não pode alterar a aplicação.
# Só storage e bootstrap/cache são graváveis.
RUN composer dump-autoload --no-dev --optimize \
    && php artisan package:discover --ansi \
    && rm -f /usr/local/bin/composer && rm -rf /tmp/composer \
    && chown -R www-data:www-data storage bootstrap/cache

COPY ${CONFIG_DIR}/php.prod.ini /usr/local/etc/php/conf.d/zz-denguard-prod.ini
COPY ${CONFIG_DIR}/entrypoint.prod.sh /usr/local/bin/denguard-entrypoint
# Via sh: o git archive grava o arquivo como 644.
ENTRYPOINT ["sh", "/usr/local/bin/denguard-entrypoint"]
CMD ["php-fpm"]
