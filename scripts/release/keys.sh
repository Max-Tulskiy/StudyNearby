#!/usr/bin/env bash
# Makes a signing key pair once: KIND is "release" (code, scripts/release/publish.sh) or "data"
# (Harvester's make release-data). The private key and its password stay with the owner
# (~/.config/postupay/); the public key goes into deploy/keys/ and is committed: the deploy checks
# every manifest against it. Two keys, so one leaked key cannot pass for the other kind.
set -euo pipefail
cd "$(dirname "$0")/../.."
kind="${1:?usage: keys.sh release|data}"
case "$kind" in release|data) ;; *) echo "usage: keys.sh release|data" >&2; exit 2 ;; esac
COSIGN_IMAGE="ghcr.io/sigstore/cosign/cosign:v3.1.4@sha256:0f06154836d2de34f887a5c273506d52ca43edaa1d9e53e6510fa78a48f69c2d"
private="$HOME/.config/postupay"
mkdir -p "$private" deploy/keys
chmod 700 "$private"
[ -e "$private/$kind.key" ] && { echo "$private/$kind.key exists; not replacing it" >&2; exit 1; }
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
# cosign asks for the password twice and writes cosign.key / cosign.pub.
docker run --rm -it -u "$(id -u):$(id -g)" -v "$work:/w" -w /w "$COSIGN_IMAGE" generate-key-pair
install -m 600 "$work/cosign.key" "$private/$kind.key"
install -m 644 "$work/cosign.pub" "deploy/keys/$kind.pub"
echo "private key: $private/$kind.key (keep it and its password safe; back them up)"
echo "public key:  deploy/keys/$kind.pub (commit it)"
