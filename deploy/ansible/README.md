English · [Русский](README.ru.md)

# Ansible

Deploys and updates «Поступай рядом» on an Ubuntu 24.04/26.04 server (x86_64 or arm64). The
manual is [docs/deploy.md](../../docs/deploy.md); this is the map. Run everything through the
Makefile in the repository root: it picks the environment's inventory and vault.

| Playbook | `make` | What |
|---|---|---|
| `playbooks/deploy_postupay.yaml` | `deploy` | the host and the whole service; safe to repeat |
| `playbooks/update_postupay.yaml` | `update` | a new code release (and the current configuration and secrets); rolls back on failure |
| `playbooks/update_postupay_data.yaml` | `update-data` | a new data release; goes back to the previous database on failure |
| `playbooks/deploy_postupay_monitoring.yaml` | `monitoring` | the monitoring alone (`deploy` includes it) |
| `playbooks/rollback_postupay.yaml` | `rollback` | removes the service and its monitoring; the data stays unless `-e postupay_remove_data=true` |

Every playbook takes `ENV=prod` (the default) or `ENV=test`, and `ANSIBLE_ARGS` for anything
more (`-K`, `-e name=value`).

## Layout

| Path | Contents |
|---|---|
| `inventory/<env>/inventory.yaml` | the server and the SSH user (gitignored; from `inventory/inventory.example.yaml`) |
| `inventory/<env>/group_vars/postupay_vms.yml` | everything the environment is configured with: the domain, the registry, where each secret comes from |
| `inventory/<env>/vault.yml` | the secrets, Ansible Vault (gitignored; `make vault ENV=<env>`, variables in `inventory/vault.yml.example`) |
| `.vault_pass.<env>` | the vault's password (gitignored) |
| `playbooks/tasks/` | checking a signed manifest on this computer; loading the vault |
| `playbooks/vars/controller.yml` | where the manifests and the public keys are on this computer |
| `roles/prepare_postupay_host/` | Docker from Ubuntu's archive, the service user, ufw, automatic security updates, SSH by key only, the journal kept 7 days |
| `roles/deploy_postupay/` | `/etc/postupay`, the commands, the release switch, the backup; `tasks_from: update`, `update_data`, `rollback` |
| `roles/deploy_postupay_monitoring/` | metrics, logs, alerts to Telegram and Grafana for one server (`docs/deploy.md`, Monitoring); `tasks_from: rollback` |

Each role starts with `validate_inputs.yml`, which stops the run and says what to set before
anything changes on the server.

## Secrets

Each secret in `group_vars/postupay_vms.yml` resolves vault first, then the environment variable
named in `inventory/vault.yml.example`, else it is empty and `validate_inputs.yml` names it. One
environment's vault password does not open another's: the Makefile passes
`--vault-id postupay-<env>@.vault_pass.<env>` when that file exists.

```bash
make vault ENV=prod                       # create (the first time) or edit
cd deploy/ansible && ansible-vault view --vault-id postupay-prod@.vault_pass.prod inventory/prod/vault.yml
```

## Checks

```bash
cd deploy/ansible
uv tool run --from ansible-lint==26.10.1 ansible-lint
```
