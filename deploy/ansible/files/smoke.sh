#!/bin/bash
# Is the deployed stack answering? The API is asked through its database (the regions), so a
# broken data switch shows too; the site through Caddy on the server itself. --no-data skips the
# database question before the first data release.
set -euo pipefail
dir="$(dirname "$0")"
data=1
[ "${1:-}" = "--no-data" ] && data=0
"$dir/compose.sh" exec -T api python -c "
import json, sys, urllib.request
with urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=10) as r:
    assert r.status == 200, 'health'
if $data:
    regions = json.load(urllib.request.urlopen('http://127.0.0.1:8000/api/regions', timeout=10))
    sys.exit(0 if regions else 'the API returns no regions')"
"$dir/compose.sh" exec -T web wget -q -O /dev/null http://127.0.0.1:8080/healthz
echo "smoke: ok"
