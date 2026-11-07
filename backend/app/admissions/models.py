from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.provenance import ProvenanceMixin

# Allowed values are enforced by check constraints in migration 0004.
SCORE_EXAM_SUM = "exam_sum"
SCORE_CERTIFICATE_AVERAGE = "certificate_average"
PAGE_STATES = (
    "queued",
    "active",
    "blocked_by_site",
    "unsafe_address",
    "too_large",
    "needs_manual_source",
    "failed",
)


class Subject(Base):
    __tablename__ = "subjects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[str] = mapped_column(Text, unique=True)


class SourcePage(Base):
    __tablename__ = "source_pages"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    institution_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("institutions.id", ondelete="CASCADE")
    )
    url: Mapped[str] = mapped_column(Text)
    kind: Mapped[str] = mapped_column(Text, default="other")
    state: Mapped[str] = mapped_column(Text, default="queued")
    fingerprint: Mapped[str | None] = mapped_column(Text)
    last_checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    failures: Mapped[int] = mapped_column(Integer, default=0)
    last_error: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Fetch(Base):
    __tablename__ = "fetches"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    page_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("source_pages.id", ondelete="CASCADE")
    )
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    http_status: Mapped[int | None] = mapped_column(Integer)
    fingerprint: Mapped[str | None] = mapped_column(Text)
    size_bytes: Mapped[int | None] = mapped_column(Integer)
    changed: Mapped[bool] = mapped_column(Boolean, default=False)
    error: Mapped[str | None] = mapped_column(Text)


class ExtractionBudget(Base):
    __tablename__ = "extraction_budget"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    token_limit: Mapped[int] = mapped_column(BigInteger)
    tokens_spent: Mapped[int] = mapped_column(BigInteger, default=0)
    pages_extracted: Mapped[int] = mapped_column(Integer, default=0)
    pages_deferred: Mapped[int] = mapped_column(Integer, default=0)


class Extraction(Base):
    __tablename__ = "extractions"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    fetch_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("fetches.id", ondelete="CASCADE"))
    budget_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey("extraction_budget.id"))
    method: Mapped[str] = mapped_column(Text)
    model: Mapped[str | None] = mapped_column(Text)
    tokens_in: Mapped[int] = mapped_column(Integer, default=0)
    tokens_out: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(Text, default="ok")
    payload: Mapped[dict[str, object]] = mapped_column(JSON, default=dict)
    note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AdmissionStat(ProvenanceMixin, Base):
    __tablename__ = "admission_stats"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    program_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("programs.id", ondelete="CASCADE")
    )
    year: Mapped[int] = mapped_column(Integer)
    study_form: Mapped[str] = mapped_column(Text, default="full_time")
    entry_base: Mapped[str] = mapped_column(Text, default="any")
    score_kind: Mapped[str] = mapped_column(Text)
    budget_places: Mapped[int | None] = mapped_column(Integer)
    paid_places: Mapped[int | None] = mapped_column(Integer)
    total_places: Mapped[int | None] = mapped_column(Integer)
    tuition: Mapped[int | None] = mapped_column(Integer)
    passing_score: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    average_score: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    evidence: Mapped[str] = mapped_column(Text, default="")
    source_page_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey("source_pages.id"))
    reference_check: Mapped[str] = mapped_column(Text, default="not_checked")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AdmissionStatHistory(Base):
    __tablename__ = "admission_stat_history"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    stat_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("admission_stats.id", ondelete="CASCADE")
    )
    replaced_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    budget_places: Mapped[int | None] = mapped_column(Integer)
    paid_places: Mapped[int | None] = mapped_column(Integer)
    total_places: Mapped[int | None] = mapped_column(Integer)
    tuition: Mapped[int | None] = mapped_column(Integer)
    passing_score: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    average_score: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    evidence: Mapped[str] = mapped_column(Text, default="")


class ExamGroup(ProvenanceMixin, Base):
    __tablename__ = "exam_groups"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    program_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("programs.id", ondelete="CASCADE")
    )
    position: Mapped[int] = mapped_column(Integer)
    evidence: Mapped[str] = mapped_column(Text, default="")
    source_page_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey("source_pages.id"))


class ExamGroupSubject(Base):
    __tablename__ = "exam_group_subjects"

    group_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("exam_groups.id", ondelete="CASCADE"), primary_key=True
    )
    subject_id: Mapped[int] = mapped_column(Integer, ForeignKey("subjects.id"), primary_key=True)
    min_score: Mapped[int | None] = mapped_column(Integer)


class ReviewItem(Base):
    __tablename__ = "review_queue"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    entity_type: Mapped[str] = mapped_column(Text)
    entity_id: Mapped[int] = mapped_column(BigInteger)
    reason: Mapped[str] = mapped_column(Text)
    detail: Mapped[str] = mapped_column(Text, default="")
    state: Mapped[str] = mapped_column(Text, default="open")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
