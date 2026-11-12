#!/usr/bin/env bash
# Secrets in the whole git history (a removed secret is still a leaked one).
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

check gitleaks 1 -- docker run --rm "${USER_ARGS[@]}" -v "$ROOT:/repo:ro" -v "$REPORTS:/reports" \
  "$GITLEAKS_IMAGE" git /repo --config /repo/.gitleaks.toml --redact --no-banner \
    --report-format json --report-path /reports/gitleaks.json

finish
