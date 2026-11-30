#!/bin/sh
# Carrega no banco de DATABASE_URL os dados versionados em etl/*/saida, na ordem F1 -> F2 -> F3 -> F4:
# os pontos da F2 apontam para os setores da F1, e as visitas da F4 para os setores e pontos já carregados.
# Roda da raiz do repositório, porque o carregar.py da F1 lê um caminho relativo. Para no primeiro erro.
# Todas as cargas são idempotentes: rodar de novo atualiza sem duplicar.
#
# Uso: DATABASE_URL=postgresql://usuario:senha@postgres:5432/denguard sh etl/carregar.sh
set -eu
cd "$(dirname "$0")/.."

# Mesmo formato JSON do json_log.py das fases F3 e F4.
log_json() {
    printf '{"datetime":"%s","level_name":"INFO","message":"%s","context":{"fase":"%s"}}\n' \
        "$(date -u +%Y-%m-%dT%H:%M:%S+00:00)" "$1" "$2"
}

for fase in f1-ibge f2-cnpj f3-infodengue-clima f4-simulacao; do
    log_json "carga iniciada" "$fase"
    python "etl/$fase/carregar.py"
done
log_json "carga concluída" "todas"
