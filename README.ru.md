[English](README.md) · Русский

# «Поступай рядом» (рабочее название)

Веб-сервис помогает российским школьникам 8–11 классов выбрать вуз или колледж: сначала показывает учебные заведения рядом с домом и оценивает шанс поступления по проходным баллам прошлых лет. Регистрации нет: профиль и баллы школьника остаются в браузере, а сервер хранит только журнал запросов за 7 дней, без местоположения школьника.

Проект ведётся по спецификациям с помощью [OpenSpec](https://github.com/Fission-AI/OpenSpec).

Документация написана на английском; рядом с каждым документом лежит русский перевод (`*.ru.md`).
Если они расходятся, верна английская версия.

## Быстрый старт

Нужны Docker Desktop, Node.js 24 и [uv](https://docs.astral.sh/uv/).

```bash
cp .env.example .env                       # затем поменять POSTGRES_PASSWORD
docker compose up --build -d --wait        # db, api, frontend
make restore-db FILE=../Database-raw/postupay-2026-11-07.dump   # готовая база
open http://127.0.0.1:5173
make install                               # зависимости бэкенда и фронтенда
make check                                 # линтеры, типы, unit-тесты, сборка
```

Подробнее — в [docs/development.ru.md](docs/development.ru.md).

Базу готовит отдельный проект **Harvester** (`../Harvester`): схему, справочную географию,
реестр учебных заведений и данные приёма. Этот проект её только читает.

## Что где лежит

| Путь | Что |
|---|---|
| `openspec/config.yaml` | контекст проекта и правила для спецификаций и задач |
| `openspec/changes/` | запланированные изменения продукта (изменения данных — в Harvester); в каждом предложение, дельты спецификаций, задачи (и дизайн, где нужен) |
| `openspec/specs/` | действующие спецификации (заполняются при архивации изменений) |
| `docs/requirements-brief.md` | бриф требований, из которого выведены спецификации ([рус.](docs/requirements-brief.ru.md)) |
| `docs/traceability.md` | какое изменение покрывает какое требование ([рус.](docs/traceability.ru.md)) |
| `docs/tech-overview-v1.md` | первый технический набросок (только Калужская область, частично устарел; [рус.](docs/tech-overview-v1.ru.md)) |

## Порядок реализации

1. `bootstrap-platform`
2. `add-devsecops-pipeline` — SAST, SCA, DAST, поиск секретов в GitHub Actions; защищает всё, что идёт после
3. `add-reference-geography`
4. `add-registry-import` (в Harvester)
5. `add-location-detection`
6. `add-institution-catalog` — первый полезный продукт (каталог по всей России, ближайшие сначала)
7. `add-admissions-ingestion` (в Harvester)
8. `add-review-console` (в Harvester)
9. `add-data-refresh` (в Harvester)
10. `add-student-onboarding`
11. `add-program-recommendation`
12. `add-admission-chance`
13. `add-comparison-and-map`
14. `add-analytics-logging`

## Работа с OpenSpec

CLI запускается без глобальной установки:

```bash
npx @fission-ai/openspec list            # изменения и прогресс задач
npx @fission-ai/openspec validate --all --strict
```

В Claude Code команда `/opsx:apply <change>` реализует изменение задача за задачей, а `/opsx:archive <change>` — архивирует готовое (спецификации переходят в `openspec/specs/`).
