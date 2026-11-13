#!/usr/bin/env bash
# The web server's logs never hold the coordinates of the nearest-city query, which locate a student
# (SEC-001, SEC-004); the client address and the rest of the request may stay (the owner's decision
# of 2026-11-13: the logs show who sends what, kept 7 days). Against the scan stack (stack.sh up):
# a request with synthetic coordinates while the API answers (the access log), one that also
# carries a script (the WAF, which writes the URI into its messages, must leave that endpoint
# alone), and one while the API is stopped, so the proxy fails and the error log writes about it.
# Either coordinate anywhere in the web logs is a finding. The access and error lines must be
# there, with the requester's address, or the check proved nothing.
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
# An extra query string may follow the coordinates.
request() {
  docker run --rm --network postupay-scan_default "$UV_IMAGE" python3 -c '
import socket, sys, urllib.error, urllib.request
with socket.create_connection(("web", 80)) as s:
    print(s.getsockname()[0])
try:
    urllib.request.urlopen(sys.argv[1], timeout=10)
except urllib.error.HTTPError:
    pass  # the 502 while the API is stopped is the point
' "http://web/api/cities/nearest?lat=$LAT&lon=$LON${1:-}"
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
  # A script in the query: inspected, the WAF would write the URI into its message.
  request '&x=%3Cscript%3Ealert(1)%3C/script%3E' >/dev/null
  docker stop "$API" >/dev/null
  down="$(request)" || status=$?
  docker start "$API" >/dev/null
  wait_healthy
  [ "$status" -eq 0 ] || return 2
  docker logs --since "$since" "$WEB" > "$LOG" 2>&1
  if grep -nF -e "$LAT" -e "$LON" "$LOG"; then
    return 1
  fi
  # The access and error lines must be in the logs, with the address they came from.
  local line
  for line in "http.log.access.*\"remote_ip\":\"$up\".*\"uri\":\"/api/cities/nearest" \
    "http.log.error.*\"remote_ip\":\"$down\".*\"uri\":\"/api/cities/nearest"; do
    grep -qE "$line" "$LOG" || { echo "missing in the web log: $line" >&2; return 2; }
  done
}

check privacy-logs 1 -- leaks
finish
