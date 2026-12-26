[English](deploy.md) · Русский

# Развёртывание

На сервере работает production-стек (`deploy/compose.prod.yml`): PostgreSQL с PostGIS, API и
Caddy, который отдаёт сайт и проксирует `/api`. Он разворачивается и обновляется с компьютера
владельца через Ansible по SSH (`deploy/ansible/`, структура — в его [README](../deploy/ansible/README.ru.md));
сервер скачивает образы из GHCR по digest.

```
GitHub Actions / компьютер владельца    GHCR                      сервер
GitHub Release v1.2.3       ── push ──► postupay-db/api/web
  └ артефакт release-manifest → скачать → make sign-release
Harvester: make release-data ── push ──► postupay-data
  └ Database-raw/release/data-release.json (подписан)
make deploy / make update ─ проверка подписи, затем по SSH ──────► конфигурация из репозитория и
                                                                    vault в /etc/postupay,
                                                                    pull по digest, запуск, проверка
                                                                    или откат
make update-data  ─ проверка подписи, затем по SSH ──────────────► восстановление в новую базу,
                                                                    переключение API или старая база
```

## Что гарантирует каждый шаг

- **Разворачиваются только подписанные релизы.** `release.json` называет каждый образ по digest
  (хэшу содержимого) и платформы, под которые он собран, и подписан ключом релизов;
  `data-release.json` — так же, ключом данных. Плейбуки проверяют подпись на компьютере владельца
  до того, как трогать сервер; изменённый файл отвергается. Закрытые ключи не покидают компьютер
  владельца (`~/.config/postupay/`). Плейбуки проверяют подписи напрямую открытыми ключами
  репозитория из `deploy/keys/`, поэтому журнал прозрачности им не нужен.
- **Релиз, который сервер не может запустить, отвергается.** Среди его платформ должна быть
  архитектура сервера (x86_64 или arm64) — проверяется до любых изменений там.
- **Релиз кода, который не поднялся, откатывается.** Обновление записывает новые digest,
  скачивает образы, запускает, ждёт проверок здоровья, запрашивает данные у API и здоровье у сайта.
  При любой ошибке возвращает предыдущий релиз и запускает его снова.
- **Релиз данных никогда не заменяет используемую базу.** Он восстанавливается в новую базу
  `postupay_<version>` рядом с текущей и сверяется с количествами, которые записал Harvester;
  API переключается на неё и должен из неё отвечать. При любой ошибке API возвращается на прежнюю
  базу, а новая удаляется. Текущая и предыдущая базы остаются.
- **API может только читать.** Он подключается как `postupay_reader`, у которого есть `SELECT`
  и ничего больше.
- **Логи показывают, кто что присылает, но никогда — где находится школьник.** Caddy пишет каждый
  запрос с адресом клиента, путём и строкой запроса, но удаляет координаты поиска ближайшего города
  (`lat`, `lon`), cookies и учётные данные; журнал ошибок проходит через тот же фильтр. На сервере
  контейнеры пишут в системный журнал хоста, который хранит 7 дней и не больше 2 ГБ
  (`journalctl -t postupay-web-1`). `make security-dynamic` проверяет, что ни одна координата не
  попадает в лог, в том числе когда прокси падает.
- **Конфигурация лежит в `/etc`, секреты — в vault.** Ansible пишет стек, Caddyfile и env-файлы в
  `/etc/postupay` (владелец root, читать может только группа `postupay`), и контейнеры монтируют
  их оттуда. Секреты берутся из Ansible Vault окружения и никогда не выводятся; изменённый пароль
  устанавливается в базе при следующем `make update`.

## На сервере

| Путь | Что | Кто пишет |
|---|---|---|
| `/etc/postupay/compose.yml` | стек (`deploy/compose.prod.yml`) | каждый deploy и update |
| `/etc/postupay/Caddyfile` | веб-сервер (`deploy/Caddyfile`), монтируется в `web` только для чтения | каждый deploy и update |
| `/etc/postupay/compose.logging.yml` | логи контейнеров в журнал хоста (`deploy/compose.journald.yml`) | каждый deploy и update |
| `/etc/postupay/waf/` | исключения WAF из Core Rule Set (`deploy/waf/`), монтируются в `web` только для чтения | каждый deploy и update |
| `/etc/postupay/site.env` | домен, режим WAF, ограничения частоты запросов | каждый deploy и update |
| `/etc/postupay/db.env`, `web.env` | пароли базы, ключ карт (из vault) | каждый deploy и update |
| `/var/lib/postupay/release.env` | digest образов, которые работают сейчас | обновления кода |
| `/var/lib/postupay/state.env` | база, которую читает API | обновления данных |
| `/usr/local/sbin/postupay-compose` | `docker compose` со всем перечисленным | каждый deploy и update |
| `/usr/local/sbin/postupay-smoke`, `postupay-backup` | проверка здоровья, дамп | каждый deploy и update |
| `/var/backups/postupay/` | ежедневные дампы (03:30), хранятся 7 дней | `postupay-backup.timer` |
| `/var/lib/postupay/metrics/backup.prom` | когда последний дамп прошёл успешно, для мониторинга | `postupay-backup.timer` |
| `/etc/postupay/monitoring/` | мониторинг: его стек, цели сбора, алерты, его секреты | каждый deploy, `make monitoring` |
| `/usr/local/sbin/postupay-monitoring-compose` | `docker compose` для мониторинга | каждый deploy, `make monitoring` |

Токен registry Ansible в файл не пишет: `docker login` хранит его в `~/.docker/config.json`
пользователя root. Файлы в `/etc/postupay` меняются через репозиторий или vault, но не руками:
следующий прогон вернёт версию из репозитория.

```bash
sudo postupay-compose ps
sudo postupay-compose logs --tail 100 api
sudo postupay-smoke
```

## Мониторинг

На том же сервере, отдельным compose-проектом `postupay-monitoring`
(`roles/deploy_postupay_monitoring`; выключается `postupay_monitoring_enabled: false`). Метрики и
логи хранятся 7 дней; стек занимает около 0,5 ГБ памяти.

- **Метрики** (VictoriaMetrics, каждые 30 с): хост (node_exporter), каждый контейнер (cAdvisor),
  PostgreSQL (postgres_exporter под ролью `postupay_monitor`, у которой есть только `pg_monitor`),
  Caddy (`:9180`, не опубликован), API (`/metrics`, вне `/api`, поэтому Caddy его не отдаёт; по
  шаблону маршрута, никогда по URL), возраст бэкапа и данных, а также проверка сайта снаружи через
  Caddy и TLS (blackbox_exporter).
- **Логи** (Loki, через Vector из журнала хоста): контейнеры приложения со строками доступа,
  ошибок и WAF от Caddy; sshd; отброшенные файрволом пакеты. Адрес клиента и путь хранятся в тексте
  строки, а не в метке; координаты поиска ближайшего города в лог не попадают никогда.
- **Алерты** (vmalert и ruler в Loki, затем Alertmanager) приходят в один чат Telegram: сайт или
  контейнер не работает, ошибки 5xx от API, медленный API, заполнены диск или память, нет
  бэкапа, истекает сертификат, волны срабатываний WAF, ограничений частоты или попыток входа по
  SSH. Без бота в vault алерты доступны через Alertmanager во внутренней сети мониторинга.

Чтобы открыть дашборд приложения локально, запустите из корня репозитория
`POSTUPAY_SSH_HOST=user@server scripts/monitoring/grafana.sh`.
Переменная `POSTUPAY_SSH_HOST` обязательна, значения по умолчанию нет. Пользователю SSH
нужен sudo без пароля для `docker inspect` на сервере. Скрипт использует локальный Docker с
`host.docker.internal` (например, Docker Desktop), curl и OpenSSL. Он открывает SSH-туннель
до VictoriaMetrics и показывает дашборд по адресу `http://127.0.0.1:3000` без входа, в режиме
просмотра. Нажмите Ctrl+C, чтобы остановить Grafana и закрыть туннель.

При обновлении `make monitoring ENV=prod` удалит старый контейнер Grafana. Том
`postupay-monitoring_grafana`, файл `/etc/postupay/monitoring/secrets/grafana_admin_password`
и каталог `/etc/postupay/monitoring/grafana/` можно удалить вручную после резервного
копирования, если оно нужно.

```bash
sudo postupay-monitoring-compose ps
journalctl -t postupay-web-1 --since -1h      # логи контейнера, работает и без мониторинга
make monitoring ENV=prod                      # после изменения настроек мониторинга
```

Бот Telegram: создайте его через @BotFather, отправьте ему сообщение из нужного чата (подойдёт и
группа), узнайте `chat.id` на `https://api.telegram.org/bot<token>/getUpdates`, затем положите
оба значения в vault (`make vault ENV=prod`) и запустите `make monitoring ENV=prod`.

Если в vault нет `vault_postupay_db_monitor_password`, сгенерируйте его командой
`openssl rand -hex 24` и добавьте через `make vault ENV=prod`.

## Один раз

1. Сервер: Ubuntu 24.04 или 26.04 LTS на x86_64 или arm64, 2 vCPU, 4 ГБ RAM, 40 ГБ SSD; доступ по
   SSH по ключу под пользователем с sudo (если sudo спрашивает у него пароль, добавьте
   `ANSIBLE_ARGS=-K` к командам `make`). Домен, чья запись A (и AAAA) указывает на сервер: Caddy
   получает для него сертификат, а по IP сайт по HTTPS не отвечает.
2. Ключи подписи (для каждого спрашивается пароль; ключи и пароли храните в резервной копии):
   `make release-keys KIND=release`, `make release-keys KIND=data`, затем закоммитьте `deploy/keys/*.pub`.
3. В настройках каждого из трёх пакетов кода в GHCR откройте **Package settings → Manage Actions access**
   и выдайте репозиторию `StudyNearby` роль **Write**. Workflow публикует образы через `GITHUB_TOKEN`.
   Для ручной публикации из Harvester нужен локальный токен с `write:packages`
   (`docker login ghcr.io`), а для Vault на сервере — отдельный токен с `read:packages`.
4. Окружение (`prod`; `test` — то же самое для тестовой машины):
   - `cp deploy/ansible/inventory/inventory.example.yaml deploy/ansible/inventory/prod/inventory.yaml`
     и укажите хост и пользователя SSH;
   - в `deploy/ansible/inventory/prod/group_vars/postupay_vms.yml` задайте домен в
     `postupay_site_address`;
   - `make vault ENV=prod`: создаёт `deploy/ansible/.vault_pass.prod` и зашифрованный
     `inventory/prod/vault.yml` с новыми паролями базы, затем открывает его: укажите ключ карт
     (ограниченный доменом в кабинете разработчика Яндекса), токен GHCR только для чтения и, для
     алертов, бота Telegram (см. «Мониторинг»).
     Оба файла Git игнорирует: храните их копию вне репозитория. Вместо vault секреты можно
     передать переменными окружения `POSTUPAY_*` (перечислены в `inventory/vault.yml.example`).
5. Опубликуйте и подпишите первый релиз кода по инструкции ниже, затем выполните
   `make deploy ENV=prod`. Команда настраивает Docker, пользователя `postupay`, файрвол,
   SSH, автоматические обновления безопасности, приложение, ежедневные бэкапы и мониторинг.
6. `cd ../Harvester && make release-data`, затем `make update-data ENV=prod`.

## Каждый релиз

Опубликуйте GitHub Release для тега вида `v1.2.3`. Workflow **Publish code images** берёт
коммит тега, загружает `postupay-db`, `postupay-api` и `postupay-web` по дайджестам и сканирует
их перед публикацией тегов версии. Сборка идёт для `linux/amd64`. Если переменная репозитория
`SECURITY_ENFORCE=true`, исправимые находки HIGH или CRITICAL останавливают выполнение
до публикации тегов.

Скачайте артефакт `release-manifest` из успешного запуска во вкладке Actions. Сверьте
`version` и `commit` с релизом GitHub и положите файл в `release/release.json`.
Подпишите и разверните релиз из корня проекта.

```bash
make sign-release
make update ENV=prod  # на новом сервере — make deploy ENV=prod
```

При обновлении каталога вручную выполните `make release-data` в `../Harvester`, затем
`make update-data ENV=prod` из `Project`. Для локальной сборки кода выполните
`make release VERSION=v1.2.3` из чистого рабочего дерева. Для сервера на ARM
передайте `PLATFORMS=linux/arm64`.

- **Изменился секрет:** `make vault ENV=prod`, затем `make update ENV=prod`.
- **Вернуться к прежнему релизу кода:** разверните его манифест снова,
  `make update ENV=prod ANSIBLE_ARGS='-e postupay_release_manifest=/path/to/release.json'`.
- **Удалить сервис:** `make rollback ENV=prod` удаляет мониторинг, стек, его конфигурацию с
  секретами, команды, таймер и служебного пользователя. Базы, указатель на текущую, бэкапы и
  история мониторинга остаются, поэтому `make deploy` поднимется на тех же данных;
  `-e postupay_remove_data=true` удаляет и их. Файрвол и настройки SSH остаются всегда.

## Тестовое окружение

`ENV=test` — то же развёртывание на локальной виртуальной машине (`inventory/test/`): адрес сайта
`postupay.internal` (собственный сертификат Caddy; добавьте `<адрес ВМ> postupay.internal` в
`/etc/hosts`), а образы берутся из локального registry вместо GHCR:

```bash
docker run -d --name vm-registry -p 127.0.0.1:5000:5000 ghcr.io/distribution/distribution:3.0.0
ssh -N -R 127.0.0.1:5000:127.0.0.1:5000 <user>@<адрес ВМ> &   # ВМ видит его как localhost:5000
REHEARSAL=1 REGISTRY=localhost:5000 PLATFORMS=linux/arm64 make release VERSION=v0.1.0
make deploy ENV=test
```

## Что проверено

Полный цикл прошёл на чистой виртуальной машине Ubuntu 26.04 (arm64) по SSH с локальным registry
вместо GHCR. Deploy подготовил хост и развернул релиз; повторный прогон ничего не изменил. Файрвол
оставил открытыми только 22, 80 и 443, SSH не принимал пароли, база и API были недоступны
снаружи. Развернулся релиз данных из Harvester: сайт по HTTPS показывал 6186 учебных заведений,
а API читал как `postupay_reader` и не мог писать.

Проверки конфигурации и секретов:

- Конфигурация лежала в `/etc/postupay`, состояние — в `/var/lib/postupay`.
- Изменение Caddyfile дошло до сайта при `make update`.
- Новые пароли базы в vault заменили старые в базе: новые принимались, неверные отвергались, а API
  продолжал отвечать.

Проверки отказов и восстановления:

- Подписанный релиз, у которого не запускается API, откатился к предыдущему.
- Релиз, собранный под amd64, был отвергнут на сервере arm64 до каких-либо изменений.
- `make rollback` удалил сервис и сохранил данные, а следующий `make deploy` поднялся на тех же
  данных.
- Бэкап сделал дамп.

Ранее, на рабочей станции: изменённый `release.json` был отвергнут ещё до сервера, а релиз данных,
содержимое которого не совпадает с его количествами, был отвергнут, и API остался на прежней базе.
