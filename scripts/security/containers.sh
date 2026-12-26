#!/usr/bin/env bash
# Containers: builds the production images (or takes IMAGES="ref ref ...") and scans each with
# Trivy for vulnerabilities, misconfiguration and secrets, writing a CycloneDX SBOM next to it.
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

if [ -z "${IMAGES:-}" ]; then
  # --pull: a cached base image would hide or invent findings.
  docker build -q --pull -t postupay-db:scan db >/dev/null
  docker build -q --pull -t postupay-api:scan backend >/dev/null
  docker build -q --pull -f frontend/Dockerfile -t postupay-web:scan . >/dev/null
  IMAGES="postupay-db:scan postupay-api:scan postupay-web:scan"
fi

# Trivy keeps its vulnerability database between runs here.
cache="${TRIVY_CACHE:-$HOME/.cache/trivy}"
mkdir -p "$cache"
trivy=(docker run --rm -v /var/run/docker.sock:/var/run/docker.sock -v "$cache:/root/.cache/trivy"
  -v "$REPORTS:/reports" "$TRIVY_IMAGE")

for image in $IMAGES; do
  # The image's own name: ghcr.io/owner/postupay-api@sha256:... -> postupay-api.
  name="${image##*/}"
  name="${name%%[:@]*}"
  # Only fixable HIGH/CRITICAL count as findings; the JSON report keeps everything.
  "${trivy[@]}" image --quiet --scanners vuln,misconfig,secret --format json \
    --output "/reports/trivy-$name.json" "$image"
  "${trivy[@]}" image --quiet --format cyclonedx --output "/reports/sbom-$name.cdx.json" "$image"
  check "trivy $name" 1 -- "${trivy[@]}" image --quiet --scanners vuln,misconfig,secret \
    --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 "$image"
done

finish
