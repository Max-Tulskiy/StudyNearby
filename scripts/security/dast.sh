#!/usr/bin/env bash
# DAST with ZAP against the scan stack (stack.sh up), through Caddy as users reach it: the API scan
# follows the OpenAPI document, the baseline scan crawls the site, and the frontend scan attacks the
# pages through the URL in a browser (DOM XSS, redirects; .zap/frontend-plan.yaml). Accepted alerts
# are listed in .zap/rules.tsv with a reason.
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

network="postupay-scan_default"
# ZAP runs as its own user and writes into /zap/wrk.
work="$REPORTS/zap"
mkdir -p "$work"
chmod 777 "$work"
cp .zap/rules.tsv .zap/frontend-plan.yaml "$work/"
zap=(docker run --rm --network "$network" -v "$work:/zap/wrk" "$ZAP_IMAGE")

# Exit codes of the ZAP scripts: 1 = FAIL alerts, 2 = WARN alerts, 3 = the scan itself failed.
check "zap api" 1 2 -- "${zap[@]}" zap-api-scan.py -t http://web/api/openapi.json -f openapi \
  -c rules.tsv -r zap-api.html -J zap-api.json -I
check "zap baseline" 1 2 -- "${zap[@]}" zap-baseline.py -t http://web/ -j \
  -c rules.tsv -r zap-baseline.html -J zap-baseline.json -I
# The pages attacked through the URL in a browser: DOM XSS and redirects (.zap/frontend-plan.yaml).
check "zap frontend" 1 2 -- "${zap[@]}" zap.sh -cmd -autorun /zap/wrk/frontend-plan.yaml

finish
