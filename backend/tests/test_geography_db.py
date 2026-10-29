"""Loader and API against a real PostGIS database (see test_migrations for the setup)."""

import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.orm import Session

from app.geography.dataset import Dataset, GeographyDataError, load_dataset
from app.geography.loader import load_geography
from app.geography.models import City, Region, RegionBorder
from app.main import create_app

DATABASE_URL = os.environ.get("TEST_DATABASE_URL")

pytestmark = pytest.mark.skipif(
    DATABASE_URL is None and not os.environ.get("CI"),
    reason="TEST_DATABASE_URL is not set",
)


@pytest.fixture
def session(monkeypatch: pytest.MonkeyPatch) -> Iterator[Session]:
    assert DATABASE_URL is not None
    monkeypatch.setenv("DATABASE_URL", DATABASE_URL)
    backend_dir = Path(__file__).resolve().parent.parent
    config = Config(str(backend_dir / "alembic.ini"))
    config.set_main_option("script_location", str(backend_dir / "migrations"))
    command.upgrade(config, "head")
    engine = create_engine(DATABASE_URL)
    with Session(engine) as db:
        # Other tests leave institutions behind that point at cities; start without them.
        db.execute(
            text(
                "TRUNCATE import_rejections, import_runs, programs, institutions, "
                "fields_of_study, sources RESTART IDENTITY CASCADE"
            )
        )
        db.commit()
        load_geography(db)
        yield db


@pytest.fixture
def client(session: Session) -> TestClient:  # noqa: ARG001 - data must be loaded first
    return TestClient(create_app())


def test_loader_is_idempotent(session: Session) -> None:
    before = (
        session.scalar(select(func.count()).select_from(City)),
        session.scalar(select(func.count()).select_from(Region)),
        session.scalar(select(func.count()).select_from(RegionBorder)),
    )
    load_geography(session)
    after = (
        session.scalar(select(func.count()).select_from(City)),
        session.scalar(select(func.count()).select_from(Region)),
        session.scalar(select(func.count()).select_from(RegionBorder)),
    )
    assert before == after
    assert before[0] and before[1] == 89


def test_kaluga_is_stored_with_region_and_point(session: Session) -> None:
    city = session.scalars(select(City).where(City.name == "Калуга")).one()
    assert city.region_code == "RU-KLU"
    # The generated geography column agrees with lat/lon.
    lon = session.scalar(
        text("SELECT ST_X(location::geometry) FROM cities WHERE id = :i"), {"i": city.id}
    )
    assert lon == pytest.approx(city.lon)


def test_loader_rejects_invalid_data_and_keeps_old_rows(session: Session) -> None:
    broken: Dataset = load_dataset()
    broken.hubs.add(("RU-KLU", "RU-NOPE"))
    with pytest.raises(GeographyDataError, match="RU-NOPE"):
        load_geography(session, broken)
    assert session.scalar(select(func.count()).select_from(Region)) == 89


def test_regions_endpoint_lists_neighbours_and_hubs(client: TestClient) -> None:
    response = client.get("/api/regions")
    assert response.status_code == 200
    regions = {r["code"]: r for r in response.json()}
    assert len(regions) == 89
    assert regions["RU-KLU"]["name"] == "Калужская область"
    assert "RU-TUL" in regions["RU-KLU"]["neighbors"]
    assert "RU-MOW" in regions["RU-KLU"]["hubs"]
    names = [r["name"] for r in response.json()]
    assert names == sorted(names)


def test_region_cities_endpoint(client: TestClient) -> None:
    response = client.get("/api/regions/RU-KLU/cities")
    assert response.status_code == 200
    cities = response.json()
    assert cities[0]["name"] == "Калуга"  # largest first
    assert {c["region_code"] for c in cities} == {"RU-KLU"}


def test_unknown_region_returns_russian_error(client: TestClient) -> None:
    response = client.get("/api/regions/RU-NOPE/cities")
    assert response.status_code == 404
    assert response.json() == {"code": "region_not_found", "message": "Регион не найден"}


@pytest.mark.parametrize(
    ("query", "expected"),
    [
        ("Калга", "Калуга"),  # typo
        ("калуга", "Калуга"),
        ("орел", "Орёл"),  # "е" for "ё"
        ("Обни", "Обнинск"),  # prefix
    ],
)
def test_city_search_finds_the_city(client: TestClient, query: str, expected: str) -> None:
    response = client.get("/api/cities", params={"q": query})
    assert response.status_code == 200
    names = [c["name"] for c in response.json()]
    assert expected in names[:3]
    first = response.json()[0]
    assert {"id", "name", "region_code", "region_name", "lat", "lon"} <= first.keys()


def test_city_search_without_match_is_empty(client: TestClient) -> None:
    response = client.get("/api/cities", params={"q": "Щщщщщ"})
    assert response.status_code == 200
    assert response.json() == []


def test_city_search_needs_two_characters(client: TestClient) -> None:
    assert client.get("/api/cities", params={"q": "К"}).status_code == 422
