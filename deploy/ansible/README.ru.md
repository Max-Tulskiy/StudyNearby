[English](README.md) · Русский

# Ansible

Разворачивает и обновляет «Поступай рядом» на сервере Ubuntu 24.04/26.04 (x86_64 или arm64).
Руководство — [docs/deploy.ru.md](../../docs/deploy.ru.md); здесь карта. Всё запускается через
Makefile в корне репозитория: он выбирает inventory и vault окружения.

| Плейбук | `make` | Что делает |
|---|---|---|
| `playbooks/deploy_postupay.yaml` | `deploy` | хост и весь сервис; можно повторять |
| `playbooks/update_postupay.yaml` | `update` | новый релиз кода (и текущие конфигурация и секреты); при ошибке откатывается |
| `playbooks/update_postupay_data.yaml` | `update-data` | новый релиз данных; при ошибке возвращается на прежнюю базу |
| `playbooks/deploy_postupay_monitoring.yaml` | `monitoring` | только мониторинг (`deploy` включает его) |
| `playbooks/rollback_postupay.yaml` | `rollback` | удаляет сервис и его мониторинг; данные остаются, если не указать `-e postupay_remove_data=true` |

Каждый плейбук принимает `ENV=prod` (по умолчанию) или `ENV=test` и `ANSIBLE_ARGS` для всего
остального (`-K`, `-e name=value`).

## Структура

| Путь | Содержимое |
|---|---|
| `inventory/<env>/inventory.yaml` | сервер и пользователь SSH (Git игнорирует; из `inventory/inventory.example.yaml`) |
| `inventory/<env>/group_vars/postupay_vms.yml` | всё, чем настраивается окружение: домен, registry, откуда берётся каждый секрет |
| `inventory/<env>/vault.yml` | секреты, Ansible Vault (Git игнорирует; `make vault ENV=<env>`, переменные — в `inventory/vault.yml.example`) |
| `.vault_pass.<env>` | пароль vault (Git игнорирует) |
| `playbooks/tasks/` | проверка подписанного манифеста на этом компьютере; загрузка vault |
| `playbooks/vars/controller.yml` | где на этом компьютере лежат манифесты и открытые ключи |
| `roles/prepare_postupay_host/` | Docker из архива Ubuntu, служебный пользователь, ufw, автоматические обновления безопасности, SSH только по ключу, журнал на 7 дней |
| `roles/deploy_postupay/` | `/etc/postupay`, команды, переключение релиза, бэкап; `tasks_from: update`, `update_data`, `rollback` |
| `roles/deploy_postupay_monitoring/` | метрики, логи, алерты в Telegram и Grafana для одного сервера (`docs/deploy.ru.md`, «Мониторинг»); `tasks_from: rollback` |

Каждая роль начинается с `validate_inputs.yml`: он останавливает прогон и говорит, что задать, до
каких-либо изменений на сервере.

## Секреты

Каждый секрет в `group_vars/postupay_vms.yml` берётся сначала из vault, затем из переменной
окружения, названной в `inventory/vault.yml.example`; иначе он пуст, и `validate_inputs.yml` его
называет. Пароль vault одного окружения не открывает другое: Makefile передаёт
`--vault-id postupay-<env>@.vault_pass.<env>`, если этот файл есть.

```bash
make vault ENV=prod                       # создать (в первый раз) или изменить
cd deploy/ansible && ansible-vault view --vault-id postupay-prod@.vault_pass.prod inventory/prod/vault.yml
```

## Проверки

```bash
cd deploy/ansible
uv tool run --from ansible-lint==26.10.1 ansible-lint
```
