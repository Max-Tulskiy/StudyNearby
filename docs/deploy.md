# Deployment

The server runs the production stack (`deploy/compose.prod.yml`): PostgreSQL with PostGIS, the
API, and Caddy serving the site and proxying `/api`. It is deployed and updated from the owner's
computer with Ansible over SSH (`deploy/ansible/`, layout in its [README](../deploy/ansible/README.md));
the server pulls the images from GHCR by digest.

```
owner's computer                         GHCR                      server
make release VERSION=v1.2.3  ── push ──► postupay-db/api/web
  └ release/release.json (signed)
Harvester: make release-data ── push ──► postupay-data
  └ Database-raw/release/data-release.json (signed)
make deploy / make update ─ checks the signature, then over SSH ──► config from the repository and
                                                                    the vault into /etc/postupay,
                                                                    pull by digest, start, check,
                                                                    or roll back
make update-data  ─ checks the signature, then over SSH ─────────► restore into a new database,
                                                                    switch the API, or keep the old
```

## What each step guarantees

- **Only signed releases are deployed.** `release.json` names every image by digest (the hash
  of its content) and the platforms it was built for, and is signed with the release key;
  `data-release.json` likewise with the data key. The playbooks check the signature on the owner's
  computer before touching the server; a changed file is refused. The private keys never leave
  the owner's computer (`~/.config/postupay/`); the public keys are committed in `deploy/keys/`. No
  transparency log is used: it would publish the private repository's name.
- **A release the server cannot run is refused.** Its platforms must include the server's
  architecture (x86_64 or arm64) before anything changes there.
- **A code release that does not come up is rolled back.** The update writes the new digests,
  pulls, starts, waits for the health checks, asks the API for data and the site for its health.
  On any failure it puts the previous release back and starts it again.
- **A data release never replaces the database in use.** It is restored into a new database
  `postupay_<version>` next to the current one and checked against the counts Harvester recorded;
  the API switches to it and must answer from it. On any failure the API goes back to the previous
  database and the new one is dropped. The current and the previous database stay.
- **The API can only read.** It connects as `postupay_reader`, which has `SELECT` and nothing
  else.
- **No log keeps where a student is.** There are no access logs; Caddy's error log keeps the path
  of a failed request without its query, client address or headers, and container output is
  capped at 30 MB per service. `make security-dynamic` checks it by making the proxy fail.
- **Configuration lives in `/etc`, secrets in the vault.** Ansible writes the stack, the Caddyfile
  and the env files into `/etc/postupay` (root's, readable by the `postupay` group only) and the
  containers mount them from there. The secrets come from the environment's Ansible Vault and are
  never printed; a changed password is set in the database on the next `make update`.

## On the server

| Path | What | Written by |
|---|---|---|
| `/etc/postupay/compose.yml` | the stack (`deploy/compose.prod.yml`) | every deploy and update |
| `/etc/postupay/Caddyfile` | the web server (`deploy/Caddyfile`), mounted read-only into `web` | every deploy and update |
| `/etc/postupay/site.env` | the domain | every deploy and update |
| `/etc/postupay/db.env`, `web.env` | the database passwords, the map key (from the vault) | every deploy and update |
| `/var/lib/postupay/release.env` | the image digests running now | code updates |
| `/var/lib/postupay/state.env` | the database the API reads | data updates |
| `/usr/local/sbin/postupay-compose` | `docker compose` with all of the above | every deploy and update |
| `/usr/local/sbin/postupay-smoke`, `postupay-backup` | the health check, the dump | every deploy and update |
| `/var/backups/postupay/` | daily dumps (03:30), kept 7 days | `postupay-backup.timer` |

The registry token is not written to a file by Ansible: `docker login` keeps it in root's
`~/.docker/config.json`. Change files in `/etc/postupay` through the repository or the vault, never
by hand: the next run puts the repository's version back.

```bash
sudo postupay-compose ps
sudo postupay-compose logs --tail 100 api
sudo postupay-smoke
```

## Once

1. A server: Ubuntu 24.04 or 26.04 LTS on x86_64 or arm64, 2 vCPU, 4 GB RAM, 40 GB SSD; SSH access
   by key as a user with sudo (when sudo asks that user for a password, add `ANSIBLE_ARGS=-K` to
   the `make` commands). A domain whose A (and AAAA) record points to it: Caddy gets the
   certificate for it, and opened by IP the site does not answer over HTTPS.
2. Signing keys (asks for a password for each; keep the keys and passwords backed up):
   `make release-keys KIND=release`, `make release-keys KIND=data`, then commit `deploy/keys/*.pub`.
3. GHCR: a token with `write:packages` on this computer (`docker login ghcr.io`), and a separate
   token with `read:packages` only for the server (it goes into the vault).
4. The environment (`prod`; `test` is the same for a test machine):
   - `cp deploy/ansible/inventory/inventory.example.yaml deploy/ansible/inventory/prod/inventory.yaml`
     and set the host and the SSH user;
   - in `deploy/ansible/inventory/prod/group_vars/postupay_vms.yml` set `postupay_site_address`
     to the domain;
   - `make vault ENV=prod`: creates `deploy/ansible/.vault_pass.prod` and the encrypted
     `inventory/prod/vault.yml` with new database passwords, then opens it: set the map key
     (restricted to the domain in the Yandex developer console) and the read-only GHCR token.
     Both files are gitignored: back them up outside the repository. Instead of the vault, the
     secrets can come from `POSTUPAY_*` environment variables (listed in
     `inventory/vault.yml.example`).
5. `make release VERSION=v1.0.0` (on an arm64 server: `PLATFORMS=linux/arm64`), then
   `make deploy ENV=prod`: Docker, the `postupay` user, the firewall (22, 80, 443 only), automatic
   security updates, SSH by key only, the configuration, the release, the daily backup. Safe to run
   again; it changes only what drifted.
6. `cd ../Harvester && make release-data`, then `make update-data ENV=prod`.

## Every release

```bash
make check && make security            # the same checks as CI
git tag v1.2.3 && make release VERSION=v1.2.3
make update ENV=prod

cd ../Harvester && make release-data   # when the data changed
cd ../Project && make update-data ENV=prod
```

`make release` needs a clean checkout: the images are built from the commit they name. It also
runs the container scan; with `SECURITY_ENFORCE=true` a fixable HIGH or CRITICAL vulnerability
stops the release before anything is signed.

- **A changed secret:** `make vault ENV=prod`, then `make update ENV=prod`.
- **Back to an earlier code release:** deploy its manifest again,
  `make update ENV=prod ANSIBLE_ARGS='-e postupay_release_manifest=/path/to/release.json'`.
- **Removing the service:** `make rollback ENV=prod` removes the stack, its configuration with the
  secrets, the commands, the timer and the service user. The databases, the pointer to the
  current one and the backups stay, so `make deploy` comes back on the same data;
  `-e postupay_remove_data=true` removes them too. The firewall and the SSH settings always stay.

## Test environment

`ENV=test` is the same deployment on a local virtual machine (`inventory/test/`): its site address
is `postupay.internal` (Caddy's own certificate; add `<VM address> postupay.internal` to
`/etc/hosts`), and it pulls from a local registry instead of GHCR:

```bash
docker run -d --name vm-registry -p 127.0.0.1:5000:5000 ghcr.io/distribution/distribution:3.0.0
ssh -N -R 127.0.0.1:5000:127.0.0.1:5000 <user>@<VM address> &   # the VM reaches it as localhost:5000
REHEARSAL=1 REGISTRY=localhost:5000 PLATFORMS=linux/arm64 make release VERSION=v0.1.0
make deploy ENV=test
```

## Tested

The full cycle ran on a clean Ubuntu 26.04 (arm64) virtual machine over SSH with a local registry
in place of GHCR. The deploy prepared the host and deployed the release; rerunning it changed
nothing. The firewall left only 22, 80 and 443 open, SSH refused passwords, and the database and
the API could not be reached from outside. A data release from Harvester deployed: the site over
HTTPS served 6186 institutions, and the API read as `postupay_reader` and could not write.

The configuration and the secrets checks:

- The configuration sat in `/etc/postupay` and the state in `/var/lib/postupay`.
- A Caddyfile change reached the site on `make update`.
- New database passwords in the vault replaced the old ones in the database: the new ones were
  accepted, wrong ones refused, and the API kept answering.

The failure and recovery checks:

- A signed release whose API does not start rolled back to the previous one.
- A release built for amd64 was refused on the arm64 server before anything changed.
- `make rollback` removed the service and kept the data, and the next `make deploy` came back on
  the same data.
- The backup made a dump.

Earlier, on a workstation: a changed `release.json` was refused before the server, and a data
release whose contents do not match its counts was refused, with the API staying on the previous
database.
