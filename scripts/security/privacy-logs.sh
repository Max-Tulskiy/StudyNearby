#!/usr/bin/env bash
# The web server keeps no request query, client address or headers in its logs (SEC-001, SEC-004):
# the nearest-city query carries a student's coordinates. Against the scan stack (stack.sh up):
# a request with synthetic coordinates while the API answers (no access log), and one while the
# API is stopped, so the proxy fails and Caddy's error log writes about it. Any of the coordinates,
# the requesting container's address or a remote_ip/client_ip field in the web logs is a finding.
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

WEB=postupay-scan-web-1
API=postupay-scan-api-1
LAT=55.123456 # synthetic, nobody's location
LON=37.654321
LOG="$REPORTS/privacy-logs.txt"

# One request from a container on the stack network, so its address is known; prints the address.
request() {
  docker run --rm --network postupay-scan_default "$UV_IMAGE" python3 -c '
import socket, sys, urllib.error, urllib.request
with socket.create_connection(("web", 80)) as s:
    print(s.getsockname()[0])
try:
    urllib.request.urlopen(sys.argv[1], timeout=10)
except urllib.error.HTTPError:
    pass  # the 502 while the API is stopped is the point
' "http://web/api/cities/nearest?lat=$LAT&lon=$LON"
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
  local since up down status=0
  since="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  sleep 1 # docker logs --since has one-second steps: nothing earlier than this check
  up="$(request)"
  docker stop "$API" >/dev/null
  down="$(request)" || status=$?
  docker start "$API" >/dev/null
  wait_healthy
  [ "$status" -eq 0 ] || return 2
  docker logs --since "$since" "$WEB" > "$LOG" 2>&1
  # The failure must have been logged, or this check proved nothing about the error log.
  grep -q '"status":502' "$LOG" || { echo "no 502 in the web log: the check did not run" >&2; return 2; }
  if grep -nF -e "$LAT" -e "$LON" -e "$up" -e "$down" -e remote_ip -e client_ip "$LOG"; then
    return 1
  fi
}

check privacy-logs 1 -- leaks
finish
