# Deployment

The server runs the production stack (`deploy/compose.prod.yml`): PostgreSQL with PostGIS, the
API, and Caddy serving the site and proxying `/api`. Everything is deployed from the owner's
computer with Ansible over SSH (`deploy/ansible/`); the server pulls images from GHCR by digest.

```
owner's computer                         GHCR                      server
make release VERSION=v1.2.3  ── push ──► postupay-db/api/web       
  └ release/release.json (signed)                                   
Harvester: make release-data ── push ──► postupay-data             
  └ Database-raw/release/data-release.json (signed)                 
make deploy       ─ checks the signature, then over SSH ─────────► pull by digest, start,
                                                                    check, or roll back
make deploy-data  ─ checks the signature, then over SSH ─────────► restore into a new database,
                                                                    switch the API, or keep the old
```

## What each step guarantees

- **Only signed releases are deployed.** `release.json` names every image by digest (the hash
  of its content) and is signed with the release key; `data-release.json` likewise with the data
  key. The playbooks check the signature on the owner's computer before touching the server; a
  changed file is refused. The private keys never leave the owner's computer
  (`~/.config/postupay/`); the public keys are committed in `deploy/keys/`. No transparency log is
  used: it would publish the private repository's name.
- **A code release that does not come up is rolled back.** `deploy.yml` writes the new digests,
  pulls, starts, waits for the health checks, asks the API for data and the site for its health.
  On any failure it puts the previous `release.env` back and starts it again.
- **A data release never replaces the database in use.** `data.yml` restores the dump into a new
  database `postupay_<version>` next to the current one, checks that it holds as many
  institutions, programmes and admission records as Harvester counted, switches the API to it and
  asks the API for data. On any failure the API goes back to the previous database and the new
  one is dropped. The current and the previous database stay; older ones are dropped.
- **The API can only read.** It connects as `postupay_reader`, which has `SELECT` and nothing
  else; the restore creates the role and grants it on every new database.
- **Secrets stay on the server.** The owner writes them by hand; Ansible only checks that they
  exist with the right permissions and never reads them.

## Once

1. A server: Ubuntu 24.04 or 26.04 LTS, 2 vCPU, 4 GB RAM, 40 GB SSD; a domain pointing to it
   (Caddy gets the certificate for it; opened by IP the site does not answer over HTTPS); SSH
   access by key as a user with sudo. When sudo asks that user for a password, add
   `ANSIBLE_ARGS=-K` to the `make` commands below. `PLATFORMS=linux/arm64` builds the releases
   for an ARM server.
2. Signing keys (asks for a password for each; keep the keys and passwords backed up):
   `make release-keys KIND=release`, `make release-keys KIND=data`, then commit
   `deploy/keys/*.pub`.
3. GHCR: a token with `write:packages` on this computer (`docker login ghcr.io`), and a separate
   token with `read:packages` only for the server.
4. `cp deploy/ansible/inventory.example.ini deploy/ansible/inventory.ini` and set the host, the
   SSH user and `site_address` (the domain).
5. On the server, as root, the secrets (owner `root`, group `postupay`, mode `640`; the group
   exists after the first `make bootstrap`, which stops and says what is missing):

   | File | Variables |
   |---|---|
   | `/etc/postupay/db.env` | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB=postupay`, `POSTGRES_READER_PASSWORD` |
   | `/etc/postupay/web.env` | `YANDEX_MAPS_API_KEY` (restricted to the domain in the Yandex developer console) |
   | `/etc/postupay/registry.env` | `REGISTRY_USER`, `REGISTRY_TOKEN` (the read-only GHCR token) |

   Generate the passwords on the server (`openssl rand -hex 24`), never copy them through chat
   or mail.
6. `make bootstrap`: Docker, the `postupay` user, the firewall (22, 80, 443 only), automatic
   security updates, SSH by key only, folders, a daily dump of the current database to
   `/var/backups/postupay` (kept 7 days). Safe to run again.

## Every release

```bash
make check && make security            # the same checks as CI
git tag v1.2.3 && make release VERSION=v1.2.3
make deploy

cd ../Harvester && make release-data   # when the data changed
cd ../Project && make deploy-data
```

`make release` needs a clean checkout: the images are built from the commit they name. It also
runs the container scan; with `SECURITY_ENFORCE=true` a fixable HIGH or CRITICAL vulnerability
stops the release before anything is signed.

## On the server

`/opt/postupay/compose.sh` is `docker compose` with all the stack's settings:

```bash
sudo /opt/postupay/compose.sh ps
sudo /opt/postupay/compose.sh logs --tail 100 api
sudo /opt/postupay/smoke.sh
```

`/opt/postupay/release.env` holds the running images, `/opt/postupay/state.env` the database the
API reads. To go back to an earlier code release, deploy its `release.json` again
(`make deploy` with `-e release_manifest=...` through `deploy/ansible`).

## Tested

The full cycle was run on a clean Ubuntu 26.04 (arm64) virtual machine over SSH, with a local
registry in place of GHCR: `bootstrap.yml` stopped on the missing secrets, then prepared the
server (passwords refused by SSH, only 22, 80 and 443 open, the database and the API not reachable
from outside) and changed nothing on the next run; a code release and a data release from
Harvester deployed (the site over HTTPS served 6186 institutions; the API reads as
`postupay_reader` and cannot write; the key reaches the browser only through `/config.js`); a
signed release whose API does not start rolled back to the previous one; the backup made a dump;
after a reboot the stack came back by itself.

Earlier, on a workstation with `connection=local`: a changed `release.json` refused before the
server; a data release whose contents do not match its counts refused, with the API staying on
the previous database.
