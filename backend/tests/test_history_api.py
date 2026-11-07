"""GET /api/programs/{id}/history against a real database."""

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
