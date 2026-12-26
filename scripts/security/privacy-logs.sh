#!/usr/bin/env bash
# Check the scan stack (stack.sh up) for synthetic coordinates in access, error and WAF logs
# (SEC-001, SEC-004, SEC-005, SEC-006). Verify that the canonical lookup works, variants get a
# 404 without Location, and the WAF still logs a control request without coordinates.
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

WEB=postupay-scan-web-1
API=postupay-scan-api-1
LAT=55.123456 # synthetic, nobody's location
LON=37.654321
LOG="$REPORTS/privacy-logs.txt"

# Send the raw paths without following redirects. Print the client address for the log check.
requests() {
  docker run --rm --network postupay-scan_default "$UV_IMAGE" python3 -c '
import http.client
import sys
from contextlib import closing

mode, lat, lon = sys.argv[1:]
nearest = "/api/cities/nearest"
coords = f"lat={lat}&lon={lon}&privacy_probe=coordinates"
xss = "x=%3Cscript%3Ealert(1)%3C/script%3E"
sqli = "x=1%27%20OR%20%271%27%3D%271"
ordinary = "Mozilla/5.0 (privacy-logs.sh)"
scanner = "sqlmap/1.8"
if mode == "up":
    cases = [
        ("canonical", f"{nearest}?{coords}", ordinary, (200,)),
        ("canonical with script", f"{nearest}?{coords}&{xss}", ordinary, (200,)),
        ("trailing slash", f"{nearest}/?{coords}", ordinary, (404,)),
        ("trailing slash with SQLi", f"{nearest}/?{coords}&{sqli}", ordinary, (404,)),
        ("case variant", f"/api/Cities/Nearest?{coords}", scanner, (404,)),
        ("encoded slash", f"/api/cities%2Fnearest?{coords}", scanner, (404,)),
        ("duplicate slash", f"/api//cities/nearest?{coords}", scanner, (404,)),
        ("other API path", f"/api/regions?{coords}&{xss}", ordinary, (404,)),
        ("encoded latitude only", f"/api/regions?%6cat={lat}&privacy_probe=coordinates&{xss}", ordinary, (404,)),
        ("mixed-case longitude only", f"/?l%4Fn={lon}&privacy_probe=coordinates", scanner, (404,)),
        ("WAF control", "/api/regions?privacy_probe=control", scanner, (200, 403)),
    ]
else:
    cases = [("proxy failure", f"{nearest}?{coords}", ordinary, (502,))]

failed = False
with closing(http.client.HTTPConnection("web", timeout=10)) as conn:
    conn.connect()
    print(conn.sock.getsockname()[0])
    for label, path, agent, expected in cases:
        conn.request("GET", path, headers={"User-Agent": agent})
        with conn.getresponse() as response:
            if response.status not in expected or response.getheader("Location") is not None:
                print(f"{label}: unexpected status or Location ({response.status})", file=sys.stderr)
                failed = True
            response.read()
sys.exit(3 if failed else 0)
' "$1" "$LAT" "$LON"
}

wait_healthy() {
  for _ in $(seq 60); do
    [ "$(docker inspect -f '{{.State.Health.Status}}' "$API")" = healthy ] && return 0
    sleep 1
  done
  echo "$API did not become healthy again" >&2
  return 2
}

leaks() {
  local since up down up_status=0 down_status=0
  since="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  sleep 1 # docker logs --since has one-second steps: nothing earlier than this check
  up="$(requests up)" || up_status=$?
  docker stop "$API" >/dev/null || return 2
  down="$(requests down)" || down_status=$?
  docker start "$API" >/dev/null || return 2
  wait_healthy || return 2
  docker logs --since "$since" "$WEB" > "$LOG" 2>&1 || return 2
  if grep -qF -e "$LAT" -e "$LON" "$LOG"; then
    echo "synthetic coordinates reached the web log" >&2
    return 1
  fi
  if grep -qE 'http\.handlers\.waf.*privacy_probe=coordinates' "$LOG"; then
    echo "a coordinate request reached the WAF" >&2
    return 1
  fi
  if [ "$up_status" -eq 3 ] || [ "$down_status" -eq 3 ]; then
    return 1
  fi
  [ "$up_status" -eq 0 ] && [ "$down_status" -eq 0 ] || return 2
  # The access and error lines must be in the logs, with the address they came from.
  local line
  for line in "http.log.access.*\"remote_ip\":\"$up\".*\"uri\":\"/api/cities/nearest.*privacy_probe=coordinates" \
    "http.log.error.*\"remote_ip\":\"$down\".*\"uri\":\"/api/cities/nearest.*privacy_probe=coordinates" \
    'http\.handlers\.waf.*privacy_probe=control'; do
    grep -qE "$line" "$LOG" || { echo "missing in the web log: $line" >&2; return 2; }
  done
}

check privacy-logs 1 -- leaks
finish
