#!/usr/bin/env bash
# A release of the code, run by the owner (`make release VERSION=v1.2.3`): builds the three images
# for the server, pushes them to the registry, scans them, and writes release/release.json, which
# names every image by digest, signed with the release key. The Ansible deploy (deploy/ansible)
# verifies that signature and deploys exactly those digests: a digest is the hash of the image, so
# a valid release.json is enough to know what runs.
#
# Needs: `docker login ghcr.io` (a token with write:packages), the release key made once with
# `make release-keys`. Environment: VERSION; optional REGISTRY (default ghcr.io/max-tulskiy),
# PLATFORMS (default linux/amd64), RELEASE_KEY (default ~/.config/postupay/release.key),
# COSIGN_PASSWORD (asked for when not set).
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${VERSION:?set VERSION, e.g. v1.2.3}"
REGISTRY="${REGISTRY:-ghcr.io/max-tulskiy}"
PLATFORMS="${PLATFORMS:-linux/amd64}"
RELEASE_KEY="${RELEASE_KEY:-$HOME/.config/postupay/release.key}"
COSIGN_IMAGE="ghcr.io/sigstore/cosign/cosign:v3.1.4@sha256:0f06154836d2de34f887a5c273506d52ca43edaa1d9e53e6510fa78a48f69c2d"
[ -f "$RELEASE_KEY" ] || { echo "no release key at $RELEASE_KEY: run make release-keys" >&2; exit 1; }
[[ "$VERSION" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "VERSION must look like v1.2.3" >&2; exit 1; }
out="release"
mkdir -p "$out"

# build NAME DOCKER_BUILD_ARGS... -> prints REGISTRY/postupay-NAME@sha256:...
build() {
  local name="$1"; shift
  docker buildx build --platform "$PLATFORMS" --push --provenance=false --sbom=false \
    --label "org.opencontainers.image.version=$VERSION" \
    --label "org.opencontainers.image.revision=$(git rev-parse HEAD)" \
    -t "$REGISTRY/postupay-$name:$VERSION" --metadata-file "$out/$name.meta.json" "$@" >&2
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
db="$(build db db)"
api="$(build api backend)"
web="$(build web -f frontend/Dockerfile .)"

# The same container scan as the security workflow; SECURITY_ENFORCE=true stops the release here.
# One platform is scanned (the first): the packages are the same on each.
for ref in "$db" "$api" "$web"; do docker pull -q --platform "${PLATFORMS%%,*}" "$ref" >/dev/null; done
IMAGES="$db $api $web" scripts/security/containers.sh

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

# The key never leaves this computer; cosign asks for its password when COSIGN_PASSWORD is unset.
tty=()
[ -t 0 ] && tty=(-it)
docker run --rm ${tty[@]+"${tty[@]}"} -e COSIGN_PASSWORD -v "$RELEASE_KEY:/keys/release.key:ro" \
  -v "$PWD/$out:/w" -w /w -u "$(id -u):$(id -g)" "$COSIGN_IMAGE" sign-blob --key /keys/release.key \
  --tlog-upload=false --use-signing-config=false --yes --bundle release.json.bundle release.json
echo "release $VERSION ready: $out/release.json — deploy it with: make update (make deploy on a new server)"
