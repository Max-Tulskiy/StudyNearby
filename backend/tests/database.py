"""The test database, built from the schema and reference geography that Harvester publishes.

The product does not own its schema: Harvester (the project that prepares the database) does,
and `make publish-schema` there refreshes `schema.sql` and `geography.sql` in this folder.
"""

import os
from functools import cache
from pathlib import Path

import pytest
from sqlalchemy import create_engine

DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
HERE = Path(__file__).resolve().parent

needs_database = pytest.mark.skipif(
    DATABASE_URL is None and not os.environ.get("CI"),
    reason="TEST_DATABASE_URL is not set",
)


@cache
def _build() -> None:
    """Replaces everything in the test database with the published schema, once per run."""
    assert DATABASE_URL is not None
    engine = create_engine(DATABASE_URL)
    connection = engine.raw_connection()
    try:
        cursor = connection.cursor()
        cursor.execute("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public")
        for name in ("schema.sql", "geography.sql"):
            cursor.execute((HERE / name).read_text(encoding="utf-8"))
        connection.commit()
    finally:
        connection.close()  # the dump empties search_path for its session
        engine.dispose()


def use_database(monkeypatch: pytest.MonkeyPatch) -> str:
    """Builds the test database if needed and points the application at it."""
    assert DATABASE_URL is not None
    _build()
    monkeypatch.setenv("DATABASE_URL", DATABASE_URL)
    return DATABASE_URL
