English · [Русский](README.ru.md)

# «Поступай рядом»

**[поступай-рядом.рф](https://xn----7sbnsrhecbngmn7o.xn--p1ai/)**

A web app for students in grades 8–11 in Russia. It lists nearby universities and colleges, lets students compare programmes, and estimates admission chances using past passing scores. Students can use it without an account. Their profile and scores stay in the browser.

## Screenshots

<table>
  <tr>
    <th scope="col">Home</th>
    <th scope="col">Catalogue</th>
    <th scope="col">Institution</th>
  </tr>
  <tr>
    <td><img src="docs/images/home.png" alt="Home page with ways to start looking for a university or college"></td>
    <td><img src="docs/images/catalog.png" alt="Catalogue of universities and colleges with filters"></td>
    <td><img src="docs/images/institution.png" alt="Institution page with information about its study programmes"></td>
  </tr>
</table>

## Stack

- Frontend uses React, TypeScript and Vite.
- Backend uses Python, FastAPI, SQLAlchemy and Psycopg.
- The database is PostgreSQL 16 with PostGIS.

## Quick start

You need Docker with the Compose plugin and Make. Copy the environment file and set `POSTGRES_PASSWORD` in `.env` before starting the stack.

```bash
cp .env.example .env
# Set POSTGRES_PASSWORD in .env before continuing.
docker compose up --build -d --wait
make seed-db
```

Open [http://localhost:5173](http://localhost:5173). The seed is a tiny sample with one institution, one programme and two years of admission data. The full catalogue is prepared by a separate private project, Harvester. The seed command requires an empty dev database.

See the [development guide](docs/development.md) for checks, optional map setup and loading a dump if you have one.

## Where things are

| Path | Contents |
|---|---|
| [frontend/](frontend/) | Web app |
| [backend/](backend/) | API and sample database fixtures |
| [db/](db/) | PostgreSQL and PostGIS image |
| [docs/](docs/) | Development and deployment guides |
| [docs/roadmap.md](docs/roadmap.md) | Implementation order |

### OpenSpec

[OpenSpec](https://github.com/Fission-AI/OpenSpec) proposals and tasks live in [openspec/changes/](openspec/changes/). Current specs are in [openspec/specs/](openspec/specs/).

## Data sources and licences

[The geography fixture](backend/tests/geography.sql) includes modified city data from GeoNames under CC BY 4.0. Attribution is required when sharing it. [GeoNames](https://www.geonames.org/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The fixture also includes region and border data from Wikidata under CC0 1.0. [Wikidata](https://www.wikidata.org/) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

See [Data sources](docs/data-sources.md) for how the data was prepared and where the catalogue data comes from.

## Licence

The code is released under the [MIT License](LICENSE). The datasets have their own terms, listed above.
