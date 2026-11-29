# denguard-web (produção): a SPA compilada do commit + nginx, que encaminha a API ao php-fpm.
# Contexto: a raiz de um "git archive" do commit (make prod-release).
FROM node:22-alpine AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM nginx:1.29-alpine
COPY docker/web/templates/ /etc/nginx/templates/
COPY --from=build /app/dist/ /srv/spa/
