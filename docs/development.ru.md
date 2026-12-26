[English](development.md) · Русский

# Руководство разработчика

## Структура

| Путь | Что |
|---|---|
| `backend/` | API (FastAPI); читает базу, но не создаёт её |
| `frontend/` | веб-приложение (React, TypeScript, Vite) |
| `db/` | образ PostgreSQL 16 + PostGIS |
| `docker-compose.yml` | локальное окружение: `db`, `api`, `frontend` |
| `deploy/compose.prod.yml` | production-стек только из образов и локальная проверка production |
| `Makefile` | одни и те же проверки локально и в CI |

## Что нужно

Для локального стека нужны Docker с плагином Compose и Make. Для проверок на хосте также
нужны Node.js 24 и [uv](https://docs.astral.sh/uv/), который может установить Python 3.12.
На Apple Silicon образ базы собирается локально, потому что у `postgis/postgis` нет сборки
под arm64.

## Запуск всего

```bash
cp .env.example .env      # затем поменять POSTGRES_PASSWORD
docker compose up --build -d --wait
make seed-db
```

| Адрес | Сервис |
|---|---|
| http://localhost:5173 | веб-приложение (dev-сервер с горячей перезагрузкой; `/api` проксируется) |
| http://127.0.0.1:8000/api/health | API |
| http://127.0.0.1:8000/api/docs | документация API |
| 127.0.0.1:5432 | база (доступна только с localhost) |

`docker compose down` останавливает всё, `docker compose down -v` заодно удаляет базу.

## Проверки

```bash
make install  # один раз: зависимости из lock-файлов
make check    # линтеры, типы и unit-тесты бэкенда и фронтенда, плюс сборка
make e2e      # браузерные тесты (нужно: cd frontend && npx playwright install chromium)
```

Если `uv` нет в `PATH`, передайте его: `make check UV=/path/to/uv`.
Бюджеты фронтенда (LCP <= 2,5 с, доступность >= 90) проверяются командой `npm run lighthouse`
в `frontend/`; если Chrome не установлен, укажите путь к Chrome/Chromium в `CHROME_PATH`.

## База данных

После запуска локального стека команда `make seed-db` загружает `backend/tests/schema.sql`,
`backend/tests/geography.sql` и небольшой пример с одним учебным заведением, одной программой
и данными приёма за два года. Для загрузки нужна пустая база. Если в базе уже есть схема,
команда завершится с ошибкой.

Приложение читает данные из базы. Полный каталог готовит отдельный закрытый проект
**Harvester**. Если у вас есть его дамп, загрузите его командой `make restore-db` вместо
`make seed-db`:

```bash
make up
make restore-db FILE=../Database-raw/postupay-2026-11-07.dump
```

Схема меняется в Harvester (миграцией там), затем `make publish-schema` в Harvester обновляет
здесь `backend/tests/schema.sql` и `backend/tests/geography.sql`, а модели SQLAlchemy в
`backend/app/*/models.py` приводятся в соответствие.

Тесты базы собирают её из этих двух файлов. Им нужна **пустая отдельная** база, потому что они
заменяют в ней всё:

```bash
docker compose exec db createdb -U postupay postupay_test
export TEST_DATABASE_URL="postgresql+psycopg://postupay:<password>@127.0.0.1:5432/postupay_test"
```

## Фронтенд: дизайн и API каталога

- **Исходник дизайна.** Экраны взяты из экспорта Claude Design в `design/mockups/` (кликабельный
  прототип — `Main.dc.html`, таблица компонентов — `DesignSystem.dc.html`, исходники макетов —
  `design/mockups/sources/`). Его стили перенесены в `frontend/src/styles/ds.css`, раскладка
  приложения — в `frontend/src/styles/layout.css`. Tailwind не используется.
- **Данные каталога.** Экраны обращаются к `/api` через `frontend/src/data/api.ts`; dev-сервер Vite проксирует запросы в бэкенд. Справочник регионов и сохранённый город загружаются до отрисовки маршрутов. Шанс поступления и баллы школьника остаются в браузере.
- **Тесты.** Unit- и браузерные тесты подменяют API каталога данными по контракту из `frontend/src/test/fixtures/`. У учебных заведений в фикстурах настоящие названия и координаты, а баллы, места и цены выдуманы. Запущенный бэкенд тестам не нужен.
- **Данные школьника** хранятся в `localStorage` (`postupay.profile`, `postupay.compare`); баллы в API не отправляются.
- **Карта** — Яндекс Карты JS API v3. Нужен ключ в `VITE_YANDEX_MAPS_API_KEY` (в `.env`, compose
  передаёт его dev-серверу): developer.tech.yandex.ru → «JavaScript API и HTTP Геокодер», с
  `localhost` в «Ограничение по HTTP Referer» (без него ключ не работает; поле принимает только
  доменные имена, поэтому открывайте приложение как http://localhost:5173, а не 127.0.0.1).
  «Ограничение по IP-адресам» оставьте пустым: оно проверяет публичный адрес браузера.
  Без ключа экран карты сообщает об этом, а список работает. Бесплатное использование требует
  открытого сервиса, видимых логотипа и копирайта Яндекса и соблюдения суточного лимита запросов.
  В production-сборке ключа нет: Caddy при каждом запросе формирует `/config.js` из
  `YANDEX_MAPS_API_KEY` в `/etc/postupay/web.env` и отдаёт `Cache-Control: no-store`. Этот файл
  хранится только на сервере. Остальные секреты сервера перечислены в [deploy.ru.md](deploy.ru.md).
- **Команды:** `npm test` (unit-тесты и тесты экранов), `npm run test:e2e` (браузерные тесты,
  включая доступность и основной сценарий), `npm run lighthouse` (бюджеты).

## Локальный production-стек

Production-образы на этом компьютере, как на сервере. Скопируйте каждый
`deploy/local-etc/*.env.example` в соответствующий `.env` и задайте локальные пароли, затем
`make prod-up`; данные загружаются через `make prod-data DATA=<образ данных>` (образ данных
делает `make release-data` в Harvester). Сайт открывается на `https://localhost` с локальным
сертификатом Caddy; `make prod-down` его останавливает. Локальные env-файлы Git игнорирует.

Сервер разворачивается через Ansible: [deploy.ru.md](deploy.ru.md).
