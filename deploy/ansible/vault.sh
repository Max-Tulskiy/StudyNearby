#!/usr/bin/env bash
# The vault of one environment (`make vault ENV=prod`). The first time: a password file
# .vault_pass.<env> and inventory/<env>/vault.yml from vault.yml.example with two new database
# passwords, encrypted. Every time: opens it in $EDITOR for the values only the owner has (the map
# key, the GHCR token). Both files are gitignored: back them up outside the repository.
set -euo pipefail
: "${ENV:?set ENV, e.g. prod}"
UV="${UV:-uv}"
case "$UV" in */*) UV="$(cd "$(dirname "$UV")" && pwd)/$(basename "$UV")" ;; esac
cd "$(dirname "$0")"
[ -d "inventory/$ENV" ] || { echo "no environment inventory/$ENV" >&2; exit 1; }
pass=".vault_pass.$ENV"
vault="inventory/$ENV/vault.yml"
vault_cmd() { "$UV" tool run --from ansible-core==2.21.5 ansible-vault "$@" --vault-id "postupay-$ENV@$pass"; }

if [ ! -f "$pass" ]; then
  (umask 077; openssl rand -base64 32 > "$pass")
  echo "new vault password: deploy/ansible/$pass (back it up; without it the vault is lost)"
fi
if [ ! -f "$vault" ]; then
  work="$(mktemp)"
  trap 'rm -f -- "$work"' EXIT
  chmod 600 "$work"
  # Each GENERATE gets its own password: hex, as the deploy requires (it goes into a URL).
  while IFS= read -r line; do
    case "$line" in *'"GENERATE"'*) line="${line/GENERATE/$(openssl rand -hex 24)}" ;; esac
    printf '%s\n' "$line"
  done < inventory/vault.yml.example > "$work"
  vault_cmd encrypt --output "$vault" "$work" >/dev/null
  echo "new vault: deploy/ansible/$vault (database passwords generated; set the rest now)"
fi
if [ -t 0 ]; then
  vault_cmd edit "$vault"
else
  echo "edit it with: cd deploy/ansible && ansible-vault edit --vault-id postupay-$ENV@$pass $vault"
fi
