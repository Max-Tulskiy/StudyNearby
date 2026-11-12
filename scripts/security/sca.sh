#!/usr/bin/env bash
# SCA: known vulnerabilities in the dependencies that ship (backend and UI), from the lock files.
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

uv_run -w /src/backend -- uv export --frozen --no-dev --no-emit-project \
  --format requirements-txt --output-file /reports/backend-requirements.txt
check pip-audit 1 -- uv_run -- uvx --quiet "$PIP_AUDIT" --strict --disable-pip --no-deps \
  -r /reports/backend-requirements.txt --format json --output /reports/pip-audit.json

# Only runtime dependencies reach users; build tools are covered by OSV below.
# shellcheck disable=SC2016 # $0 expands in the inner shell
check "npm audit" 1 -- sh -c \
  'cd frontend && npm audit --omit=dev --audit-level=high --json > "$0"' "$REPORTS/npm-audit.json"

check osv-scanner 1 -- docker run --rm "${USER_ARGS[@]}" -v "$ROOT:/src:ro" -v "$REPORTS:/reports" \
  "$OSV_IMAGE" scan source --lockfile /src/backend/uv.lock --lockfile /src/frontend/package-lock.json \
    --format json --output-file /reports/osv.json

finish
