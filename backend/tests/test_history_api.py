"""GET /api/programs/{id}/history against a real database."""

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
        db.execute(text("TRUNCATE sources, institutions CASCADE"))
        db.commit()
        yield db
        db.rollback()
        db.execute(text("TRUNCATE sources, institutions CASCADE"))
        db.commit()


def _program(session: Session) -> int:
    session.execute(text("INSERT INTO sources (code, name, kind) VALUES ('s', 'S', 'website')"))
    institution = session.execute(
        text(
            "INSERT INTO institutions (registry_key, name, type) "
            "VALUES ('k', 'U', 'university') RETURNING id"
        )
    ).scalar_one()
    return int(
        session.execute(
            text(
                "INSERT INTO programs (institution_id, code, level) "
                "VALUES (:i, '09.03.01', 'bachelor') RETURNING id"
            ),
            {"i": institution},
        ).scalar_one()
    )


def _stat(session: Session, program: int, year: int, score: float | None, published: bool) -> None:
    session.execute(
        text(
            "INSERT INTO admission_stats (program_id, year, score_kind, passing_score, source_id, "
            "retrieved_at, published) SELECT :p, :y, 'exam_sum', :s, id, now(), :pub "
            "FROM sources WHERE code = 's'"
        ),
        {"p": program, "y": year, "s": score, "pub": published},
    )


def test_history_counts_years_with_published_passing_scores(session: Session) -> None:
    program = _program(session)
    _stat(session, program, 2024, 205, True)
    _stat(session, program, 2025, 212, True)
    _stat(session, program, 2023, 198, False)  # not published: not counted
    _stat(session, program, 2022, None, True)  # places only, no passing score
    session.commit()
    body = TestClient(create_app()).get(f"/api/programs/{program}/history").json()
    assert body == {"program_id": program, "years": [2024, 2025], "length": 2}


def test_programme_without_statistics_has_length_zero(session: Session) -> None:
    program = _program(session)
    session.commit()
    body = TestClient(create_app()).get(f"/api/programs/{program}/history").json()
    assert body["length"] == 0 and body["years"] == []


def test_unknown_programme_is_404(session: Session) -> None:
    assert TestClient(create_app()).get("/api/programs/999999/history").status_code == 404
