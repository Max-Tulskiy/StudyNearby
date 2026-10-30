"""Provenance rules against a real database (see test_migrations for the setup)."""

import os
from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.catalog.models import Institution, Source
from app.provenance import published_only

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
        yield db
        db.rollback()
        db.execute(text("TRUNCATE sources, institutions CASCADE"))  # also rows left by other suites
        db.commit()


def _institution(key: str, **fields: object) -> Institution:
    return Institution(registry_key=key, name=key, type="college", **fields)


def test_row_without_source_cannot_be_published(session: Session) -> None:
    session.add(_institution("no-source", published=True, retrieved_at=datetime.now(UTC)))
    with pytest.raises(IntegrityError, match="ck_institutions_published_has_source"):
        session.flush()


def test_row_without_retrieval_date_cannot_be_published(session: Session) -> None:
    source = Source(code="s", name="s", kind="registry")
    session.add(source)
    session.flush()
    session.add(_institution("no-date", published=True, source_id=source.id))
    with pytest.raises(IntegrityError, match="ck_institutions_published_has_source"):
        session.flush()


def test_unknown_verification_status_is_refused(session: Session) -> None:
    session.add(_institution("bad-status", status="maybe"))
    with pytest.raises(IntegrityError, match="ck_institutions_status"):
        session.flush()


def test_published_only_hides_unpublished_and_unsourced_rows(session: Session) -> None:
    source = Source(code="s", name="s", kind="registry")
    session.add(source)
    session.flush()
    now = datetime.now(UTC)
    session.add_all(
        [
            _institution("shown", published=True, source_id=source.id, retrieved_at=now),
            _institution("draft", published=False, source_id=source.id, retrieved_at=now),
            _institution("unsourced"),  # unpublished by default and without a source
        ]
    )
    session.flush()
    query = published_only(select(Institution.registry_key), Institution)
    assert session.scalars(query).all() == ["shown"]
