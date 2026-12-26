[English](README.md) · Русский

# «Поступай рядом»

**[поступай-рядом.рф](https://xn----7sbnsrhecbngmn7o.xn--p1ai/)**

Веб-сервис для школьников 8–11 классов в России. Он показывает ближайшие вузы и колледжи, помогает сравнивать программы и оценивает шансы на поступление по проходным баллам прошлых лет. Регистрация не нужна. Профиль и баллы школьника остаются в браузере.

## Скриншоты

<table>
  <tr>
    <th scope="col">Главная</th>
    <th scope="col">Каталог</th>
    <th scope="col">Учебное заведение</th>
  </tr>
  <tr>
    <td><img src="docs/images/home.png" alt="Главная страница, с которой можно начать поиск вуза или колледжа"></td>
    <td><img src="docs/images/catalog.png" alt="Каталог вузов и колледжей с фильтрами"></td>
    <td><img src="docs/images/institution.png" alt="Страница учебного заведения с информацией о программах обучения"></td>
  </tr>
</table>

## Стек

- Фронтенд использует React, TypeScript и Vite.
- Бэкенд использует Python, FastAPI, SQLAlchemy и Psycopg.
- База данных — PostgreSQL 16 с PostGIS.

## Быстрый старт

Нужны Docker с плагином Compose и Make. Скопируйте файл окружения и задайте `POSTGRES_PASSWORD` в `.env` перед запуском.

```bash
cp .env.example .env
# Задайте POSTGRES_PASSWORD в .env перед запуском.
docker compose up --build -d --wait
make seed-db
```

Откройте [http://localhost:5173](http://localhost:5173). Команда загружает небольшой пример с одним учебным заведением, одной программой и данными приёма за два года. Полный каталог готовит отдельный закрытый проект Harvester. Для загрузки примера нужна пустая локальная база.

Проверки, настройка карты и загрузка готового дампа описаны в [руководстве разработчика](docs/development.ru.md).

## Что где лежит

| Путь | Содержимое |
|---|---|
| [frontend/](frontend/) | Веб-приложение |
| [backend/](backend/) | API и данные для примера |
| [db/](db/) | Образ PostgreSQL с PostGIS |
| [docs/](docs/) | Руководства по разработке и развёртыванию |
| [docs/roadmap.ru.md](docs/roadmap.ru.md) | Порядок реализации |

### OpenSpec

Предложения и задачи [OpenSpec](https://github.com/Fission-AI/OpenSpec) хранятся в [openspec/changes/](openspec/changes/). Действующие спецификации находятся в [openspec/specs/](openspec/specs/).

## Источники данных и лицензии

[Географический справочник](backend/tests/geography.sql) содержит изменённые данные о городах из GeoNames под лицензией CC BY 4.0. При распространении этих данных нужно указывать авторство. [GeoNames](https://www.geonames.org/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

В справочнике также есть данные о регионах и их границах из Wikidata под лицензией CC0 1.0. [Wikidata](https://www.wikidata.org/) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

Как готовились данные и откуда берутся сведения для каталога, описано в документе [«Источники данных»](docs/data-sources.ru.md).

## Лицензия

Код распространяется под [лицензией MIT](LICENSE). У наборов данных свои условия, указанные выше.
