"""The published-only filter against a real database."""

from collections.abc import Iterator
from datetime import UTC, datetime

import pytest
from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import Session

from app.catalog.models import Institution, Source
from app.provenance import published_only
from tests.database import needs_database, use_database

pytestmark = needs_database


@pytest.fixture
def session(monkeypatch: pytest.MonkeyPatch) -> Iterator[Session]:
    url = use_database(monkeypatch)
    with Session(create_engine(url)) as db:
        yield db
        db.rollback()
        db.execute(text("TRUNCATE sources, institutions CASCADE"))  # also rows left by other suites
        db.commit()


def _institution(key: str, **fields: object) -> Institution:
    return Institution(registry_key=key, name=key, type="college", **fields)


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
