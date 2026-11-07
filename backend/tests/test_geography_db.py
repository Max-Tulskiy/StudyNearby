"""The geography API against a real PostGIS database with the published reference data."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from tests.database import needs_database, use_database

pytestmark = needs_database


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    use_database(monkeypatch)
    yield TestClient(create_app())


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
    assert {c["regionCode"] for c in cities} == {"RU-KLU"}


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
    assert {"id", "name", "regionCode", "regionName", "lat", "lon"} <= first.keys()


def test_city_search_without_match_is_empty(client: TestClient) -> None:
    response = client.get("/api/cities", params={"q": "Щщщщщ"})
    assert response.status_code == 200
    assert response.json() == []


def test_city_search_needs_two_characters(client: TestClient) -> None:
    assert client.get("/api/cities", params={"q": "К"}).status_code == 422
