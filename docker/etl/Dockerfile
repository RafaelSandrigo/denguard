# Carga dos dados versionados do ETL (F1 -> F4) no Postgres: make dados-carregar / make prod-dados-carregar.
# Só o que os carregar.py usam (etl/requirements-carga.txt). O etl/requirements.txt (geopandas, pandas,
# matplotlib) serve para gerar os dados, não para carregar. Contexto: raiz do repositório (local) ou do
# git archive do commit (.release, produção); o que entra está em Dockerfile.dockerignore.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY etl/requirements-carga.txt etl/
RUN pip install --no-cache-dir -r etl/requirements-carga.txt

COPY etl/ etl/
# Num clone no Windows com core.autocrlf o script chega com CRLF, que o sh do container não executa.
RUN sed -i 's/\r$//' etl/carregar.sh

USER nobody
CMD ["sh", "etl/carregar.sh"]
