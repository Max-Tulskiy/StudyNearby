from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.admissions.models import AdmissionStat
from app.catalog.api import LEVELS
from app.catalog.models import Institution, Program
from app.db import get_session
from app.errors import ERROR_RESPONSES, ApiError
from app.provenance import published_only

router = APIRouter(prefix="/api", tags=["admissions"], responses=ERROR_RESPONSES)


class HistoryOut(BaseModel):
    program_id: int
    years: list[int]  # years that have a published passing score, ascending
    length: int  # how many years of passing scores the programme has


@router.get("/programs/{program_id}/history")
def get_history(program_id: int, session: Annotated[Session, Depends(get_session)]) -> HistoryOut:
    """The years with a published passing score for a programme, and how many there are.

    A programme the catalogue would not show (unpublished, inactive, unsupported level, or of a
    hidden institution) answers exactly like a missing one, so IDs cannot reveal hidden rows.
    """
    visible = session.scalar(
        published_only(
            select(Program.id)
            .join(Institution, Institution.id == Program.institution_id)
            .where(
                Program.id == program_id,
                Program.active.is_(True),
                Program.level.in_(LEVELS),
                Institution.active.is_(True),
            ),
            Program,
            Institution,
        )
    )
    if visible is None:
        raise ApiError(404, "program_not_found", "Программа не найдена")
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
