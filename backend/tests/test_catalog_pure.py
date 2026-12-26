import pytest
from fastapi.testclient import TestClient
from psycopg.errors import QueryCanceled
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.catalog.api import SEARCH_MAX_WORDS, _subject, like_pattern, search_words
from app.catalog.parsing import parse_years
from app.catalog.spheres import spheres_for
from app.db import get_session
from app.main import create_app


def test_spheres_cover_the_contract() -> None:
    assert spheres_for("01.03.01") == ["it", "eng"]
    assert spheres_for("09.02.07") == ["it"]
    assert spheres_for("31.05.01") == ["med"]
    assert spheres_for("44.03.01") == ["edu"]
    assert spheres_for("55.03.01") == ["art"]
    assert spheres_for("unknown") == []


def test_duration_parser() -> None:
    assert parse_years("") is None
    assert parse_years("4 года") == 4
    assert parse_years("3 года 10 месяцев") == 3.8
    assert parse_years("4") == 4
    assert parse_years("unknown") is None


def test_foreign_languages_merge() -> None:
    assert _subject("Английский язык") == "eng"
    assert _subject("Немецкий язык") == "eng"
    assert _subject("Творческое испытание") == "creative"


def test_search_words_are_distinct_normalised_and_bounded() -> None:
    assert search_words("  Ёлка   ЁЛКА  калуга ") == ["елка", "калуга"]
    many = " ".join(f"w{i}" for i in range(50))
    assert search_words(many) == [f"w{i}" for i in range(SEARCH_MAX_WORDS)]
    assert search_words("   ") == []


def test_like_pattern_matches_user_wildcards_literally() -> None:
    assert like_pattern("инф") == "%инф%"
    assert like_pattern("100%") == "%100\\%%"
    assert like_pattern("a_b") == "%a\\_b%"
    assert like_pattern("a\\b") == "%a\\\\b%"


def test_superscript_digits_are_not_a_duration() -> None:
    """Found by fuzzing: '¹'.isdigit() is true, but float('¹') fails."""
    assert parse_years("¹") is None


def test_institution_offset_above_cap_is_invalid(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://localhost/db")
    app = create_app()
    app.dependency_overrides[get_session] = lambda: Session()
    client = TestClient(app, raise_server_exceptions=False)
    response = client.get("/api/institutions", params={"offset": 10001})
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["query", "offset"]


def test_cancelled_statement_is_service_unavailable(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://localhost/db")
    app = create_app()

    def cancelled_session() -> Session:
        raise OperationalError(None, None, QueryCanceled())

    app.dependency_overrides[get_session] = cancelled_session
    response = TestClient(app, raise_server_exceptions=False).get("/api/institutions")
    assert response.status_code == 503
    assert response.json() == {
        "code": "query_cancelled",
        "message": "Запрос к базе данных отменён",
    }
