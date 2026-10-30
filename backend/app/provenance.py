"""Provenance of factual records: where a value came from, when, and how far it is verified.

Every factual table has `source_id`, `retrieved_at`, `status` ('auto' or 'reviewed') and
`published`. The database refuses to publish a row without a source and a date; user-facing
queries go through `published_only` so unpublished rows never reach a response.
"""

from datetime import datetime
from typing import Any

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, Select, Text, false
from sqlalchemy.orm import Mapped, mapped_column

STATUS_AUTO = "auto"
STATUS_REVIEWED = "reviewed"


class ProvenanceMixin:
    source_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("sources.id"), default=None)
    retrieved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=None)
    status: Mapped[str] = mapped_column(Text, default=STATUS_AUTO, server_default=STATUS_AUTO)
    published: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())


def published_only[S: Select[Any]](query: S, *models: type[ProvenanceMixin]) -> S:
    """Restricts a query to rows that may be shown to users.

    Pass every provenance model the query selects from or joins, so a join cannot
    bring back an unpublished row through the side door.
    """
    for model in models:
        query = query.where(
            model.published.is_(True),
            model.source_id.is_not(None),
            model.retrieved_at.is_not(None),
        )
    return query
