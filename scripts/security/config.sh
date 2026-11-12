#!/usr/bin/env bash
# The build and delivery configuration: GitHub workflows (zizmor, actionlint) and Dockerfiles
# (Hadolint).
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

# zizmor: 1 is an error of the tool, 10-14 are findings by severity. Offline: no GitHub token.
check zizmor 10 11 12 13 14 -- docker run --rm "${USER_ARGS[@]}" -v "$ROOT:/repo:ro" \
  "$ZIZMOR_IMAGE" --offline --config /repo/.github/zizmor.yml --format plain /repo/.github/workflows
docker run --rm -v "$ROOT:/repo:ro" "$ZIZMOR_IMAGE" --offline --config /repo/.github/zizmor.yml --format sarif \
  /repo/.github/workflows > "$REPORTS/zizmor.sarif" || true

check actionlint 1 -- docker run --rm "${USER_ARGS[@]}" -v "$ROOT:/repo:ro" -w /repo \
  "$ACTIONLINT_IMAGE" -no-color

# Settings (trusted registries, accepted rules) live in .hadolint.yaml.
for dockerfile in backend/Dockerfile frontend/Dockerfile frontend/Dockerfile.dev db/Dockerfile; do
  [ -f "$dockerfile" ] || continue
  check "hadolint $dockerfile" 1 -- docker run --rm -i \
    -v "$ROOT/.hadolint.yaml:/.config/hadolint.yaml:ro" "$HADOLINT_IMAGE" \
    hadolint --no-color - < "$dockerfile"
done

finish
