from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.admissions.models import AdmissionStat
from app.catalog.models import Program
from app.db import get_session
from app.provenance import published_only

router = APIRouter(prefix="/api", tags=["admissions"])


class HistoryOut(BaseModel):
    program_id: int
    years: list[int]  # years that have a published passing score, ascending
    length: int  # how many years of passing scores the programme has


@router.get("/programs/{program_id}/history")
def get_history(program_id: int, session: Annotated[Session, Depends(get_session)]) -> HistoryOut:
    """The years with a published passing score for a programme, and how many there are."""
    if session.get(Program, program_id) is None:
        raise HTTPException(status_code=404, detail="Programme not found")
    years = session.scalars(
        published_only(
            select(AdmissionStat.year)
            .where(AdmissionStat.program_id == program_id, AdmissionStat.passing_score.is_not(None))
            .distinct()
            .order_by(AdmissionStat.year),
            AdmissionStat,
        )
    ).all()
    return HistoryOut(program_id=program_id, years=list(years), length=len(years))
