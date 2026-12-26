"""Nothing personal reaches the logs: request URLs carry user coordinates."""

import logging
import re
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import ProgrammingError

from app.config import get_settings
from app.db import get_engine
from app.main import create_app
from tests.database import needs_database, use_database

BACKEND = Path(__file__).resolve().parent.parent


@pytest.fixture(autouse=True)
def _restore_access_logger() -> Iterator[None]:
    logger = logging.getLogger("uvicorn.access")
    disabled = logger.disabled
    yield
    logger.disabled = disabled


def test_app_turns_off_the_http_access_log(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://u:p@localhost/db")
    logging.getLogger("uvicorn.access").disabled = False
    create_app()
    assert logging.getLogger("uvicorn.access").disabled


def test_coordinates_do_not_reach_the_access_log(
    monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://u:p@localhost/db")
    client = TestClient(create_app())
    with caplog.at_level(logging.INFO):
        logging.getLogger("uvicorn.access").info(
            '%s - "%s %s HTTP/%s" %d',
            "127.0.0.1:5000",
            "GET",
            "/api/cities/nearest?lat=54.51392&lon=36.23922",
            "1.1",
            200,
        )
        client.get("/api/health")
    assert "54.51392" not in caplog.text


def test_nearest_city_trailing_slash_does_not_redirect(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://u:p@localhost/db")
    client = TestClient(create_app(), follow_redirects=False)
    response = client.get("/api/cities/nearest/?lat=54.51392&lon=36.23922")

    assert response.status_code == 404
    assert "location" not in response.headers
    assert response.json() == {"code": "not_found", "message": "Страница не найдена"}


def test_container_starts_without_access_log() -> None:
    dockerfile = (BACKEND / "Dockerfile").read_text(encoding="utf-8")
    command = re.search(r"^CMD \[(.*?)\]", dockerfile, re.MULTILINE | re.DOTALL)
    assert command is not None and '"--no-access-log"' in command.group(1)


@needs_database
def test_coordinates_do_not_reach_a_database_error(monkeypatch: pytest.MonkeyPatch) -> None:
    """A failed statement is logged with its message; the bound coordinates must not be in it."""
    use_database(monkeypatch)
    get_settings.cache_clear()
    get_engine.cache_clear()
    try:
        with pytest.raises(ProgrammingError) as error, get_engine().connect() as conn:
            conn.execute(text("SELECT * FROM no_such_table WHERE lat = :lat"), {"lat": 54.51392})
        assert "54.51392" not in str(error.value)
    finally:
        get_settings.cache_clear()
        get_engine.cache_clear()
