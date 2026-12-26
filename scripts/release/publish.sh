#!/usr/bin/env bash
# Build and scan the three code images before tagging them, then write release/release.json.
# The owner signs it in the same run (`make release VERSION=v1.2.3`) or signs the manifest produced
# by GitHub Actions (`make sign-release`). Ansible verifies the manifest against the public key.
#
# Needs: `docker login ghcr.io` (a token with write:packages), the release key made once with
# `make release-keys`. Environment: VERSION; optional REGISTRY (default ghcr.io/max-tulskiy),
# PLATFORMS (default linux/amd64), RELEASE_KEY (default ~/.config/postupay/release.key),
# COSIGN_PASSWORD (asked for when not set).
set -euo pipefail
cd "$(dirname "$0")/../.."
out="release"
RELEASE_KEY="${RELEASE_KEY:-$HOME/.config/postupay/release.key}"
COSIGN_IMAGE="ghcr.io/sigstore/cosign/cosign:v3.1.4@sha256:0f06154836d2de34f887a5c273506d52ca43edaa1d9e53e6510fa78a48f69c2d"

require_release_key() {
  [ -f "$RELEASE_KEY" ] || { echo "no release key at $RELEASE_KEY: run make release-keys" >&2; exit 1; }
}

sign_manifest() {
  if [ ! -f "$out/release.json" ]; then
    echo "missing $out/release.json: download the release-manifest artifact from GitHub Actions" >&2
    exit 1
  fi
  # Cosign asks for the password when COSIGN_PASSWORD is unset.
  local tty=()
  [ -t 0 ] && tty=(-it)
  docker run --rm ${tty[@]+"${tty[@]}"} -e COSIGN_PASSWORD -v "$RELEASE_KEY:/keys/release.key:ro" \
    -v "$PWD/$out:/w" -w /w -u "$(id -u):$(id -g)" "$COSIGN_IMAGE" sign-blob --key /keys/release.key \
    --tlog-upload=false --use-signing-config=false --yes --bundle release.json.bundle release.json
  echo "signed $out/release.json — use make update (make deploy on a new server)"
}

case "${1:-}" in
  "") require_release_key ;;
  --unsigned) ;; # GitHub Actions publishes images without access to the signing key.
  --sign-only) require_release_key; sign_manifest; exit ;;
  *) echo "usage: $0 [--unsigned|--sign-only]" >&2; exit 2 ;;
esac

: "${VERSION:?set VERSION, e.g. v1.2.3}"
REGISTRY="${REGISTRY:-ghcr.io/max-tulskiy}"
PLATFORMS="${PLATFORMS:-linux/amd64}"
[[ "$VERSION" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "VERSION must look like v1.2.3" >&2; exit 1; }
mkdir -p "$out"

# build NAME DOCKER_BUILD_ARGS... -> prints REGISTRY/postupay-NAME@sha256:...
build() {
  local name="$1"; shift
  docker buildx build --builder "$builder" --platform "$PLATFORMS" --provenance=false --sbom=false \
    --label "org.opencontainers.image.version=$VERSION" \
    --label "org.opencontainers.image.revision=$(git rev-parse HEAD)" \
    --output "type=image,name=$REGISTRY/postupay-$name,push=true,push-by-digest=true" \
    --metadata-file "$out/$name.meta.json" "$@" >&2
  local digest
  digest="$(python3 -c 'import json, sys; print(json.load(open(sys.argv[1]))["containerimage.digest"])' \
    "$out/$name.meta.json")"
  echo "$REGISTRY/postupay-$name@$digest"
}

# A release is made from a clean checkout of a commit, so the digests match the code it names
# (REHEARSAL=1 lifts this for a dry run against a local registry, never for a real release).
if [ -n "$(git status --porcelain)" ] && [ "${REHEARSAL:-}" != 1 ]; then
  echo "the working tree has changes: commit first" >&2
  exit 1
fi

# The default Docker driver cannot push by digest.
builder="$(docker buildx create --driver docker-container)"
trap 'docker buildx rm "$builder" >/dev/null' EXIT
db="$(build db db)"
api="$(build api backend)"
web="$(build web -f frontend/Dockerfile .)"

# The same container scan as the security workflow; SECURITY_ENFORCE=true stops the release here.
# One platform is scanned (the first): the packages are the same on each.
for ref in "$db" "$api" "$web"; do docker pull -q --platform "${PLATFORMS%%,*}" "$ref" >/dev/null; done
IMAGES="$db $api $web" scripts/security/containers.sh

# Publish the version tags once the scan passes, preserving each manifest's digest.
for ref in "$db" "$api" "$web"; do
  docker buildx imagetools create --prefer-index=false -t "${ref%@*}:$VERSION" "$ref"
done

# The platforms let the deploy refuse a release the server's architecture cannot run.
python3 - "$out/release.json" "$VERSION" "$(git rev-parse HEAD)" "$PLATFORMS" "$db" "$api" "$web" <<'PY'
import json, sys
from datetime import datetime, timezone
path, version, commit, platforms, db, api, web = sys.argv[1:]
json.dump({"version": version, "commit": commit,
           "created": datetime.now(timezone.utc).isoformat(timespec="seconds"),
           "platforms": platforms.split(","),
           "images": {"db": db, "api": api, "web": web}},
          open(path, "w"), indent=2)
PY

if [ "${1:-}" = --unsigned ]; then
  echo "published $VERSION; manifest ready for signing at $out/release.json"
else
  sign_manifest
fi
