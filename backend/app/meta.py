from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.catalog.models import ImportRun, Source
from app.db import get_session

router = APIRouter(prefix="/api", tags=["meta"])


class MetaOut(BaseModel):
    # Latest successful update per type of data, e.g. {"registry": "2026-10-30T01:35:36Z"}.
    updated: dict[str, datetime]


def latest_updates(session: Session) -> dict[str, datetime]:
    """The latest successful update per type of data; also exported as a metric (app/metrics.py)."""
    rows = session.execute(
        select(Source.kind, func.max(ImportRun.finished_at))
        .join(Source, Source.id == ImportRun.source_id)
        .where(ImportRun.status == "succeeded", ImportRun.finished_at.is_not(None))
        .group_by(Source.kind)
    )
    return {kind: finished for kind, finished in rows if finished is not None}


@router.get("/meta")
def get_meta(session: Annotated[Session, Depends(get_session)]) -> MetaOut:
    """When each type of data was last refreshed successfully (types never loaded are absent)."""
    return MetaOut(updated=latest_updates(session))
