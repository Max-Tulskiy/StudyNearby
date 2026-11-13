#!/usr/bin/env bash
# The production stack the dynamic checks (DAST, API fuzzing) run against: the images built from
# this checkout, throwaway passwords, the published schema and a small seed. It runs as its own
# compose project on other ports, so a local stack is left alone.
#   stack.sh up | down
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

export COMPOSE_PROJECT_NAME=postupay-scan
export POSTUPAY_ETC="$ROOT/.security-stack"
export SITE_ADDRESS="http://web" # plain HTTP inside the network: the scanners reach it as "web"
export HTTP_PORT=18080 HTTPS_PORT=18443
# The scanners send thousands of requests from one address: the API's rate limit would answer them
# with 429 and hide the application from DAST. The nearest-city limit stays, for waf.sh to test.
export RATE_LIMIT_API="${RATE_LIMIT_API:-1000000}"
export DB_IMAGE=postupay-db:scan API_IMAGE=postupay-api:scan WEB_IMAGE=postupay-web:scan
compose=(docker compose -f deploy/compose.prod.yml --env-file "$POSTUPAY_ETC/db.env"
  --env-file "$POSTUPAY_ETC/state.env")

case "${1:-}" in
  up)
    # Fresh secrets for every run; they live only in this gitignored folder and are never printed.
    mkdir -p "$POSTUPAY_ETC"
    chmod 700 "$POSTUPAY_ETC"
    password="$(openssl rand -hex 24)"
    (
      umask 077
      printf 'POSTGRES_USER=postupay\nPOSTGRES_PASSWORD=%s\nPOSTGRES_DB=postupay\n' "$password" \
        > "$POSTUPAY_ETC/db.env"
      printf 'POSTGRES_READER_PASSWORD=%s\n' "$(openssl rand -hex 24)" >> "$POSTUPAY_ETC/db.env"
      printf 'POSTUPAY_DB=postupay\n' > "$POSTUPAY_ETC/state.env"
      printf 'YANDEX_MAPS_API_KEY=\n' > "$POSTUPAY_ETC/web.env"
    )
    # Mounted into the web container, which reads it as another user: not secret, world-readable.
    install -m 644 deploy/Caddyfile "$POSTUPAY_ETC/Caddyfile"
    install -d -m 755 "$POSTUPAY_ETC/waf"
    install -m 644 deploy/waf/*.conf "$POSTUPAY_ETC/waf/"
    docker build -q -t "$DB_IMAGE" db >/dev/null
    docker build -q -t "$API_IMAGE" backend >/dev/null
    docker build -q -f frontend/Dockerfile -t "$WEB_IMAGE" . >/dev/null
    "${compose[@]}" up -d --wait db
    for file in backend/tests/schema.sql backend/tests/geography.sql; do
      # shellcheck disable=SC2016 # the variables expand inside the db container
      "${compose[@]}" exec -T db sh -c 'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
        < "$file" >/dev/null
    done
    # The seed uses the backend's own code and dependencies, in the uv image on the stack network.
    uv_run --network "${COMPOSE_PROJECT_NAME}_default" -w /src/backend \
      -e "DATABASE_URL=postgresql+psycopg://postupay:$password@db:5432/postupay" \
      -e UV_PROJECT_ENVIRONMENT=/tmp/venv -- uv run --quiet --frozen python -m tests.seed
    unset password
    # The API reads with the same read-only role as in production (deploy/data/restore.sh).
    # shellcheck disable=SC2016 # the variables expand inside the db container
    "${compose[@]}" exec -T db sh -c 'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
      -v password="$POSTGRES_READER_PASSWORD"' >/dev/null <<'SQL'
CREATE ROLE postupay_reader LOGIN PASSWORD :'password';
GRANT USAGE ON SCHEMA public TO postupay_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO postupay_reader;
SQL
    "${compose[@]}" up -d --wait
    echo "scan stack is up: network ${COMPOSE_PROJECT_NAME}_default, site http://web, api http://api:8000"
    ;;
  down)
    # Compose needs the variables even to stop; placeholders do when the files are gone.
    mkdir -p "$POSTUPAY_ETC"
    [ -f "$POSTUPAY_ETC/db.env" ] || printf 'POSTGRES_READER_PASSWORD=x\n' > "$POSTUPAY_ETC/db.env"
    [ -f "$POSTUPAY_ETC/state.env" ] || printf 'POSTUPAY_DB=x\n' > "$POSTUPAY_ETC/state.env"
    [ -f "$POSTUPAY_ETC/web.env" ] || : > "$POSTUPAY_ETC/web.env"
    "${compose[@]}" down -v --remove-orphans
    rm -f "$POSTUPAY_ETC"/*.env
    ;;
  waf-mode)
    # The stack starts with the WAF in DetectionOnly, so DAST and fuzzing see every answer and
    # the logs show what would be blocked; waf.sh switches it to On to check the blocking.
    export WAF_MODE="${2:?usage: $0 waf-mode DetectionOnly|On}"
    "${compose[@]}" up -d --wait web
    ;;
  *)
    echo "usage: $0 up|down|waf-mode MODE" >&2
    exit 2
    ;;
esac
