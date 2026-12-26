from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session

from app.config import get_settings


class Base(DeclarativeBase):
    pass


@lru_cache
def get_engine() -> Engine:
    settings = get_settings()
    # A failed statement is logged with its traceback; hide_parameters keeps the bound values
    # (such as the user's coordinates in /api/cities/nearest) out of that message.
    return create_engine(
        settings.database_url,
        connect_args={"options": f"-c statement_timeout={settings.statement_timeout_ms}"},
        pool_pre_ping=True,
        hide_parameters=True,
    )


def get_session() -> Iterator[Session]:
    with Session(get_engine()) as session:
        yield session
