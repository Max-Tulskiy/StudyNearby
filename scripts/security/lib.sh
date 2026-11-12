# Shared by the security checks: pinned tool images, the report folder, and the rule that turns
# findings into a failure only when SECURITY_ENFORCE=true. Sourced, never run on its own.
# shellcheck shell=bash disable=SC2034 # the variables are for the scripts that source this

# Images are pinned by digest (the tag is for people); Dependabot cannot update these, so
# refresh them by hand: `docker buildx imagetools inspect <image>:<tag>`.
SEMGREP_IMAGE="docker.io/semgrep/semgrep:1.183.0@sha256:2e45517a85e13a9cca14a2a00df6bb48affd66b8ebfae1b0991cd57578362fb0"
GITLEAKS_IMAGE="ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f"
ZIZMOR_IMAGE="ghcr.io/zizmorcore/zizmor:1.31.1@sha256:42d409dbb851d4c5d35a058cf042b828bea1e3f2884378c526eb0974780e18d9"
ACTIONLINT_IMAGE="docker.io/rhysd/actionlint:1.7.12@sha256:b1934ee5f1c509618f2508e6eb47ee0d3520686341fec936f3b79331f9315667"
HADOLINT_IMAGE="ghcr.io/hadolint/hadolint:v2.15.1@sha256:32dac94127fd60b7b7e3fbfc65e1383b9b5e25c9bfd7b8536de7a539fe68a12d"
TRIVY_IMAGE="docker.io/aquasec/trivy:0.76.1@sha256:790fd66d1697395d8693d1acaa1ea702406a20f109b6fc7bac8db623eca6c06c"
OSV_IMAGE="ghcr.io/google/osv-scanner:v2.7.0@sha256:4f3b7e2c64b9d38a5febc5a7e4a3dfef1d1362f726dea7a2ef4762b46469fcd0"
ZAP_IMAGE="ghcr.io/zaproxy/zaproxy:2.17.0@sha256:9624669db72f54d86c4b46a7064518bd9bf79d8c61a4c31befa9923489f328af"
# Python tools run from PyPI at an exact version, inside the uv image: nothing is installed on
# the host, and a laptop and CI run the same thing.
UV_IMAGE="ghcr.io/astral-sh/uv:0.13.6-python3.12-trixie-slim@sha256:bf889bda77474aa50c351caf1538b855ef2b7a30add45f26ca50dcb6ade06402"
BANDIT="bandit[toml]==1.9.4"
PIP_AUDIT="pip-audit==2.10.1"
SCHEMATHESIS="schemathesis==4.32.7"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
REPORTS="${SECURITY_REPORTS:-$ROOT/security-reports}"
mkdir -p "$REPORTS"
# Tool containers write as the caller, so reports stay readable and removable.
USER_ARGS=(--user "$(id -u):$(id -g)")
FINDINGS=0

# uv_run ARGS...: `uv` in its image, the repository at /src (read-only), reports at /reports.
# Extra docker options go before `--`: uv_run --network host -- uvx tool ...
uv_run() {
  local options=()
  while [ "$#" -gt 0 ] && [ "$1" != "--" ]; do options+=("$1"); shift; done
  [ "$#" -gt 0 ] && shift
  docker run --rm "${USER_ARGS[@]}" -e HOME=/tmp -e UV_CACHE_DIR=/tmp/uv-cache \
    -v "$ROOT:/src:ro" -v "$REPORTS:/reports" -w /src ${options[@]+"${options[@]}"} "$UV_IMAGE" "$@"
}

# check NAME FINDINGS_CODES... -- COMMAND...
# Runs one scanner. An exit code listed as "findings" is reported and fails only when enforcing;
# any other non-zero code means the tool itself broke, which always fails.
check() {
  local name="$1"; shift
  local codes=()
  while [ "$1" != "--" ]; do codes+=("$1"); shift; done
  shift
  echo "::group::$name"
  local status=0
  "$@" || status=$?
  echo "::endgroup::"
  if [ "$status" -eq 0 ]; then
    echo "$name: clean"
  elif printf '%s\n' "${codes[@]}" | grep -qx "$status"; then
    echo "::warning::$name: findings (exit $status), report in $(basename "$REPORTS")/"
    FINDINGS=1
  else
    echo "::error::$name: the tool failed (exit $status)"
    exit "$status"
  fi
}

# The end of every script: findings fail the run only under SECURITY_ENFORCE=true.
finish() {
  if [ "$FINDINGS" -ne 0 ] && [ "${SECURITY_ENFORCE:-false}" = "true" ]; then
    echo "::error::findings and SECURITY_ENFORCE=true"
    exit 1
  fi
}
