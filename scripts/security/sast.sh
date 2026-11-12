#!/usr/bin/env bash
# SAST: Semgrep over the backend and the UI, Bandit over the backend.
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

# Public rule packs need no account; metrics stay off.
check semgrep 1 -- docker run --rm "${USER_ARGS[@]}" -v "$ROOT:/src:ro" -v "$REPORTS:/reports" \
  -w /src -e HOME=/tmp "$SEMGREP_IMAGE" \
  semgrep scan --metrics=off --error --quiet \
    --config p/python --config p/owasp-top-ten --config p/secrets \
    --config p/typescript --config p/react \
    --sarif-output /reports/semgrep.sarif --json-output /reports/semgrep.json \
    backend/app frontend/src deploy

# Settings (skips, tests excluded) live in backend/pyproject.toml [tool.bandit].
check bandit 1 -- uv_run -- uvx --quiet "$BANDIT" -c backend/pyproject.toml -r backend/app \
  -f json -o /reports/bandit.json

finish
