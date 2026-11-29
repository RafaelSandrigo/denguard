# 0001 — Stack: Laravel API + SPA React/Vite + PostgreSQL/PostGIS em Docker

- Status: Aceito
- Data: 2026-11-29

## Contexto

O Denguard trabalha com dados geográficos (localização de ocorrências e áreas) e será desenvolvido por
vários colaboradores num hackathon. O ambiente precisa subir igual em qualquer máquina, com poucos passos.

## Decisão

- **Backend:** Laravel 13 (PHP 8.5) só como API JSON (`/api/v1`), com Sanctum para autenticação.
- **Frontend:** SPA React + TypeScript com Vite, separada do backend (`frontend/`), servida na mesma origem
  da API.
- **Banco:** PostgreSQL 17 com PostGIS 3.5, para consultas espaciais no próprio banco.
- **Cache, fila e sessão:** Redis.
- **Ambiente:** Docker Compose, com um arquivo para o ambiente local e outro para produção, operados pelo
  `Makefile`. Nenhuma ferramenta além de Docker e make é exigida no host.

## Consequências

- Frontend e backend evoluem e são testados de forma independente; o contrato entre eles é a API.
- Mesma origem: sem CORS e com cookies de sessão do Sanctum disponíveis para a SPA.
- Consultas espaciais (raio, polígono, distância) ficam no banco, com índices espaciais.
- Extensões do Postgres exigem superusuário: são criadas no script de init do banco, não em migrations.
