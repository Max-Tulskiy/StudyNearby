"""GET /api/meta against a real database."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from app.main import create_app
from tests.database import needs_database, use_database

pytestmark = needs_database


@pytest.fixture
def session(monkeypatch: pytest.MonkeyPatch) -> Iterator[Session]:
    url = use_database(monkeypatch)
    with Session(create_engine(url)) as db:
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
