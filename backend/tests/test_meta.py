"""GET /api/meta against a real database (see test_migrations for the setup)."""

import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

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
    with Session(create_engine(DATABASE_URL)) as db:
        db.execute(
            text("TRUNCATE import_rejections, import_runs, sources RESTART IDENTITY CASCADE")
        )
        db.commit()
        yield db
        db.rollback()
        db.execute(
            text("TRUNCATE import_rejections, import_runs, sources RESTART IDENTITY CASCADE")
        )
        db.commit()


def _run(session: Session, status: str, finished: str | None) -> None:
    session.execute(
        text(
            "INSERT INTO import_runs (source_id, status, finished_at) "
            "SELECT id, :s, CAST(:f AS timestamptz) FROM sources WHERE code = 'reg'"
        ),
        {"s": status, "f": finished},
    )


def test_meta_is_empty_before_any_import(session: Session) -> None:
    response = TestClient(create_app()).get("/api/meta")
    assert response.status_code == 200
    assert response.json() == {"updated": {}}


def test_meta_reports_the_latest_successful_run_per_type(session: Session) -> None:
    session.execute(
        text("INSERT INTO sources (code, name, kind) VALUES ('reg', 'Registry', 'registry')")
    )
    _run(session, "succeeded", "2026-10-01T10:00:00+00:00")
    _run(session, "succeeded", "2026-10-30T01:35:36+00:00")
    _run(session, "failed", "2026-11-15T00:00:00+00:00")  # later, but failed
    _run(session, "running", None)
    session.commit()

    response = TestClient(create_app()).get("/api/meta")

    assert response.status_code == 200
    assert response.json() == {"updated": {"registry": "2026-10-30T01:35:36Z"}}
