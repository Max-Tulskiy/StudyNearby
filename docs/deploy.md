English · [Русский](deploy.ru.md)

# Deployment

The server runs the production stack (`deploy/compose.prod.yml`): PostgreSQL with PostGIS, the
API, and Caddy serving the site and proxying `/api`. It is deployed and updated from the owner's
computer with Ansible over SSH (`deploy/ansible/`, layout in its [README](../deploy/ansible/README.md));
the server pulls the images from GHCR by digest.

```
GitHub Actions / owner's computer       GHCR                      server
GitHub Release v1.2.3       ── push ──► postupay-db/api/web
  └ release-manifest artifact → download → make sign-release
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
  the owner's computer (`~/.config/postupay/`). The playbooks verify signatures directly with the
  repository's public keys in `deploy/keys/`, so they do not require a transparency log.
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
- **The logs show who sends what, never where a student is.** Caddy logs every request with the
  client address, path and query, but drops the nearest-city coordinates (`lat`, `lon`), cookies
  and credentials; the error log goes through the same filter. On the server the containers log
  into the host's journal, which keeps 7 days and at most 2 GB (`journalctl -t postupay-web-1`).
  `make security-dynamic` checks that no coordinate reaches the log, also when the proxy fails.
- **Configuration lives in `/etc`, secrets in the vault.** Ansible writes the stack, the Caddyfile
  and the env files into `/etc/postupay` (root's, readable by the `postupay` group only) and the
  containers mount them from there. The secrets come from the environment's Ansible Vault and are
  never printed; a changed password is set in the database on the next `make update`.

## On the server

| Path | What | Written by |
|---|---|---|
| `/etc/postupay/compose.yml` | the stack (`deploy/compose.prod.yml`) | every deploy and update |
| `/etc/postupay/Caddyfile` | the web server (`deploy/Caddyfile`), mounted read-only into `web` | every deploy and update |
| `/etc/postupay/compose.logging.yml` | the containers' logs into the host's journal (`deploy/compose.journald.yml`) | every deploy and update |
| `/etc/postupay/waf/` | the WAF's exceptions to the Core Rule Set (`deploy/waf/`), mounted read-only into `web` | every deploy and update |
| `/etc/postupay/site.env` | the domain, the WAF mode, the rate limits | every deploy and update |
| `/etc/postupay/db.env`, `web.env` | the database passwords, the map key (from the vault) | every deploy and update |
| `/var/lib/postupay/release.env` | the image digests running now | code updates |
| `/var/lib/postupay/state.env` | the database the API reads | data updates |
| `/usr/local/sbin/postupay-compose` | `docker compose` with all of the above | every deploy and update |
| `/usr/local/sbin/postupay-smoke`, `postupay-backup` | the health check, the dump | every deploy and update |
| `/var/backups/postupay/` | daily dumps (03:30), kept 7 days | `postupay-backup.timer` |
| `/var/lib/postupay/metrics/backup.prom` | when the last dump succeeded, for the monitoring | `postupay-backup.timer` |
| `/etc/postupay/monitoring/` | the monitoring: its stack, scrape targets, alerts, its secrets | every deploy, `make monitoring` |
| `/usr/local/sbin/postupay-monitoring-compose` | `docker compose` for the monitoring | every deploy, `make monitoring` |

The registry token is not written to a file by Ansible: `docker login` keeps it in root's
`~/.docker/config.json`. Change files in `/etc/postupay` through the repository or the vault, never
by hand: the next run puts the repository's version back.

```bash
sudo postupay-compose ps
sudo postupay-compose logs --tail 100 api
sudo postupay-smoke
```

## Monitoring

On the same server, as its own compose project `postupay-monitoring`
(`roles/deploy_postupay_monitoring`; off with `postupay_monitoring_enabled: false`). Metrics and
logs are kept 7 days; the stack takes about 0.5 GB of memory.

- **Metrics** (VictoriaMetrics, every 30 s): the host (node_exporter), every container (cAdvisor),
  PostgreSQL (postgres_exporter as `postupay_monitor`, which has `pg_monitor` only), Caddy (`:9180`,
  not published), the API (`/metrics`, outside `/api`, so Caddy never serves it; by route template,
  never by URL), the backup's age and the data's, and the site probed from outside through Caddy
  and TLS (blackbox_exporter).
- **Logs** (Loki, through Vector from the host's journal): the application's containers, with
  Caddy's access, error and WAF lines; sshd; the firewall's blocked packets. The client address and
  path are in the line, not in a label; the nearest-city coordinates never reach a log.
- **Alerts** (vmalert and Loki's ruler, then Alertmanager) go to one Telegram chat: the site or a
  container down, 5xx from the API, a slow API, a full disk or memory, a missing backup, an
  expiring certificate, waves of WAF matches, rate-limited requests or SSH attempts. Without a bot
  in the vault, the alerts are available through Alertmanager on the monitoring network.

To open the application dashboard locally, run
`POSTUPAY_SSH_HOST=user@server scripts/monitoring/grafana.sh` from the repository root.
`POSTUPAY_SSH_HOST` is required and has no default. The SSH user needs passwordless sudo for
`docker inspect` on the server. The script uses local Docker with `host.docker.internal`
(as provided by Docker Desktop), curl and OpenSSL. It opens an SSH tunnel to VictoriaMetrics and
serves the dashboard at `http://127.0.0.1:3000` as an anonymous viewer. Press Ctrl+C to stop
Grafana and close the tunnel.

On upgrade, `make monitoring ENV=prod` removes the old Grafana container. The
`postupay-monitoring_grafana` volume, `/etc/postupay/monitoring/secrets/grafana_admin_password`
and `/etc/postupay/monitoring/grafana/` remain for manual cleanup after any needed backup.

```bash
sudo postupay-monitoring-compose ps
journalctl -t postupay-web-1 --since -1h      # the container logs, also without the monitoring
make monitoring ENV=prod                      # after changing monitoring settings
```

A Telegram bot: create it with @BotFather, send it a message from the chat (a group works too),
read `chat.id` at `https://api.telegram.org/bot<token>/getUpdates`, then put both into the vault
(`make vault ENV=prod`) and run `make monitoring ENV=prod`.

If the vault lacks `vault_postupay_db_monitor_password`, generate it with `openssl rand -hex 24`
and add it with `make vault ENV=prod`.

## Once

1. A server: Ubuntu 24.04 or 26.04 LTS on x86_64 or arm64, 2 vCPU, 4 GB RAM, 40 GB SSD; SSH access
   by key as a user with sudo (when sudo asks that user for a password, add `ANSIBLE_ARGS=-K` to
   the `make` commands). A domain whose A (and AAAA) record points to it: Caddy gets the
   certificate for it, and opened by IP the site does not answer over HTTPS.
2. Signing keys (asks for a password for each; keep the keys and passwords backed up):
   `make release-keys KIND=release`, `make release-keys KIND=data`, then commit `deploy/keys/*.pub`.
3. For each of the three code packages in GHCR, grant `StudyNearby` the **Write** role under
   **Package settings → Manage Actions access**. The workflow publishes with `GITHUB_TOKEN`.
   Use a local token with `write:packages` for the manual Harvester release
   (`docker login ghcr.io`), and a separate `read:packages` token for the server's vault.
4. The environment (`prod`; `test` is the same for a test machine):
   - `cp deploy/ansible/inventory/inventory.example.yaml deploy/ansible/inventory/prod/inventory.yaml`
     and set the host and the SSH user;
   - in `deploy/ansible/inventory/prod/group_vars/postupay_vms.yml` set `postupay_site_address`
     to the domain;
   - `make vault ENV=prod`: creates `deploy/ansible/.vault_pass.prod` and the encrypted
     `inventory/prod/vault.yml` with new database passwords, then opens it: set the map key
     (restricted to the domain in the Yandex developer console), the read-only GHCR token and,
     for the alerts, the Telegram bot (see Monitoring).
     Both files are gitignored: back them up outside the repository. Instead of the vault, the
     secrets can come from `POSTUPAY_*` environment variables (listed in
     `inventory/vault.yml.example`).
5. Publish and sign the first code release as described below, then run `make deploy ENV=prod`.
   It sets up Docker, the `postupay` user, the firewall, SSH, automatic security updates,
   the application, daily backups and monitoring.
6. `cd ../Harvester && make release-data`, then `make update-data ENV=prod`.

## Every release

Publish a GitHub Release for a tag such as `v1.2.3`. The **Publish code images** workflow uses
the tagged commit, pushes `postupay-db`, `postupay-api` and `postupay-web` by digest, and scans
them before publishing the version tags. It builds for `linux/amd64`. With the repository
variable `SECURITY_ENFORCE=true`, fixable HIGH or CRITICAL findings stop the run before tagging.

Download the `release-manifest` artifact from the successful Actions run. Check its
`version` and `commit` against the GitHub release and place its `release.json` at
`release/release.json`. Sign and deploy it from the repository root.

```bash
make sign-release
make update ENV=prod  # use make deploy ENV=prod on a new server
```

When the data changes, publish it manually with `make release-data` in `../Harvester`, then
run `make update-data ENV=prod` from `Project`. For a local code release, run
`make release VERSION=v1.2.3` from a clean checkout. Use `PLATFORMS=linux/arm64` if that
release targets an ARM server.

- **A changed secret:** `make vault ENV=prod`, then `make update ENV=prod`.
- **Back to an earlier code release:** deploy its manifest again,
  `make update ENV=prod ANSIBLE_ARGS='-e postupay_release_manifest=/path/to/release.json'`.
- **Removing the service:** `make rollback ENV=prod` removes the monitoring, the stack, its
  configuration with the secrets, the commands, the timer and the service user. The databases,
  the pointer to the current one, the backups and the monitoring's history stay, so `make deploy` comes back on the same data;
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
