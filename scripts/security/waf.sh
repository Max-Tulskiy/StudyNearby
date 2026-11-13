#!/usr/bin/env bash
# The WAF and the rate limit in front of the site (deploy/Caddyfile), against the scan stack
# (stack.sh up), with the WAF switched to On: typical attacks must get 403, the site's own requests
# must not (Russian search text with quotes, numbers and dashes included), and a burst of
# nearest-city lookups must get 429 (waf_probe.py). A passed attack, a blocked ordinary request or
# no 429 is a finding. The WAF goes back to DetectionOnly afterwards.
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

# Compose reports its progress on stderr: shown only when the switch fails.
switch() {
  local out
  out="$(scripts/security/stack.sh waf-mode "$1" 2>&1)" || { echo "$out" >&2; return 1; }
}

blocking() {
  local status=0
  switch On || return 2
  uv_run --network postupay-scan_default -- \
    python3 /src/scripts/security/waf_probe.py "${RATE_LIMIT_NEAREST:-30}" \
    | tee "$REPORTS/waf.txt" || status=$?
  switch DetectionOnly || return 2
  return "$status"
}

check waf 1 -- blocking
finish
