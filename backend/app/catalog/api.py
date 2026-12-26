"""Published institution and programme catalogue."""

from collections import defaultdict
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import and_, case, exists, func, literal, or_, select, union_all
from sqlalchemy.orm import Session, aliased

from app.admissions.models import AdmissionStat, ExamGroup, ExamGroupSubject, SourcePage, Subject
from app.catalog.models import FieldOfStudy, Institution, Program, Source
from app.catalog.parsing import parse_years
from app.catalog.spheres import SPHERES, spheres_for
from app.db import get_session
from app.errors import ERROR_RESPONSES, ApiError
from app.geography.api import CityContractOut, city_contract
from app.geography.models import City, Region, RegionBorder, RegionHub
from app.provenance import published_only

router = APIRouter(prefix="/api", tags=["catalog"], responses=ERROR_RESPONSES)
SessionDep = Annotated[Session, Depends(get_session)]
LEVELS = ("spo", "bachelor", "specialist")
# Every search word adds a correlated subquery and several fuzzy predicates, so the length of
# `q` and the number of distinct words that reach SQL are bounded.
SEARCH_MAX_LENGTH = 100
SEARCH_MAX_WORDS = 5
FORMS = {"full_time": "full", "mixed": "part", "part_time": "extramural"}
REVERSE_FORMS = {value: key for key, value in FORMS.items()}
EXAM_NAMES = {
    "Русский язык": "rus",
    "Математика": "math",
    "Физика": "phys",
    "Информатика": "inf",
    "Химия": "chem",
    "Биология": "bio",
    "История": "hist",
    "Обществознание": "soc",
    "Литература": "lit",
    "География": "geo",
    "Творческое испытание": "creative",
    "Профессиональное испытание": "professional",
    "Испытание по физической подготовке": "physical",
}
SPECIAL = ("creative", "professional", "physical")


class SourceOut(BaseModel):
    url: str
    retrievedAt: str
    status: str
    name: str


class PointOut(BaseModel):
    lat: float
    lon: float


class InstitutionOut(BaseModel):
    id: str
    name: str
    shortName: str
    type: str
    parentId: str | None = None
    parentName: str | None = None
    parentWebsite: str | None = None
    cityId: str | None = None
    address: str
    point: PointOut | None = None
    website: str
    dorm: bool | None = None
    accredited: bool
    detail: str
    knownDirections: list[str]
    source: SourceOut
    openDays: list[dict[str, str]] = []


class YearStatOut(BaseModel):
    year: int
    passing: float | None
    average: float | None
    places: int | None
    paidPlaces: int | None
    totalPlaces: int | None
    tuition: int | None


class ExamGroupOut(BaseModel):
    subjects: list[str]
    min: dict[str, int] | None = None


class ProgramOut(BaseModel):
    id: str
    institutionId: str
    code: str
    name: str
    level: str
    baseGrade: int
    form: str
    years: float | None
    field: str
    spheres: list[str]
    scoreKind: str
    groups: list[ExamGroupOut]
    history: list[YearStatOut]
    tuition: int | None
    jobs: list[str] = []
    source: SourceOut


class InstitutionSummary(BaseModel):
    institution: InstitutionOut
    city: CityContractOut | None
    tier: int
    distanceKm: float | None
    programCount: int
    budgetPlaces: int


class InstitutionList(BaseModel):
    total: int
    items: list[InstitutionSummary]


class InstitutionDetail(BaseModel):
    institution: InstitutionOut
    city: CityContractOut | None
    programs: list[ProgramOut]


class ProgramItem(BaseModel):
    program: ProgramOut
    institution: InstitutionOut
    city: CityContractOut | None
    tier: int
    distanceKm: float | None


class ProgramList(BaseModel):
    total: int
    items: list[ProgramItem]


class ProgramDetail(BaseModel):
    program: ProgramOut
    institution: InstitutionOut
    city: CityContractOut | None


def _visible(model: Any) -> Any:
    return and_(
        model.published.is_(True), model.source_id.is_not(None), model.retrieved_at.is_not(None)
    )


def _subject(name: str) -> str | None:
    if name in EXAM_NAMES:
        return EXAM_NAMES[name]
    if any(
        word in name.lower()
        for word in ("иностран", "английск", "немецк", "французск", "испанск", "китайск")
    ):
        return "eng"
    return None


def search_words(q: str) -> list[str]:
    """Distinct normalised words of a catalogue query, at most SEARCH_MAX_WORDS of them."""
    needle = q.strip().lower().replace("ё", "е")
    return list(dict.fromkeys(needle.split()))[:SEARCH_MAX_WORDS]


def like_pattern(word: str) -> str:
    """A `%word%` pattern in which `%`, `_` and `\\` from the user match literally."""
    escaped = word.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


def _subject_matches(subjects: list[str], *, include_special: bool = False) -> Any:
    selected = set(subjects)
    if include_special:
        selected.update(SPECIAL)
    names = [name for name, key in EXAM_NAMES.items() if key in selected]
    conditions = [Subject.name.in_(names)]
    if "eng" in selected:
        conditions.extend(
            Subject.name.ilike(f"%{part}%")
            for part in ("иностран", "английск", "немецк", "французск", "испанск", "китайск")
        )
    return or_(*conditions)


def _source(session: Session, row: Any, page_id: int | None = None) -> SourceOut:
    source = session.get(Source, row.source_id) if row.source_id else None
    page = session.get(SourcePage, page_id) if page_id else None
    return SourceOut(
        url=(page.url if page else source.url if source else "") or "",
        retrievedAt=row.retrieved_at.date().isoformat() if row.retrieved_at else "",
        status=row.status,
        name=source.name if source else "",
    )


def _place(
    session: Session, city_id: int | None, region: str | None
) -> tuple[City | None, str | None]:
    city = session.get(City, city_id) if city_id is not None else None
    return city, city.region_code if city else region


def _tier(region: str | None) -> Any:
    if region is None:
        return literal(3)
    borders = select(RegionBorder.neighbour_code).where(RegionBorder.region_code == region)
    hubs = select(RegionHub.hub_code).where(RegionHub.region_code == region)
    return case(
        (func.coalesce(Institution.region_code, City.region_code) == region, 0),
        (func.coalesce(Institution.region_code, City.region_code).in_(borders), 1),
        (func.coalesce(Institution.region_code, City.region_code).in_(hubs), 2),
        else_=3,
    )


def _distance(city: City | None) -> Any:
    if city is None:
        return literal(None)
    lon = func.coalesce(Institution.lon, City.lon)
    lat = func.coalesce(Institution.lat, City.lat)
    point = func.ST_GeogFromText(func.concat("SRID=4326;POINT(", lon, " ", lat, ")"))
    origin = func.ST_GeogFromText(f"SRID=4326;POINT({city.lon} {city.lat})")
    return case(
        (and_(lon.is_not(None), lat.is_not(None)), func.ST_Distance(point, origin) / 1000),
        else_=None,
    )


def _city(session: Session, institution: Institution) -> CityContractOut | None:
    if institution.city_id is None:
        return None
    cache: dict[int, CityContractOut | None] = session.info.setdefault("catalog_cities", {})
    if institution.city_id in cache:
        return cache[institution.city_id]
    row = session.execute(
        select(City, Region.name).join(Region).where(City.id == institution.city_id)
    ).first()
    cache[institution.city_id] = city_contract(*row) if row else None
    return cache[institution.city_id]


def _latest_budget() -> Any:
    latest = aliased(AdmissionStat)
    return (
        select(func.coalesce(func.sum(AdmissionStat.budget_places), 0))
        .join(Program, Program.id == AdmissionStat.program_id)
        .where(
            Program.institution_id == Institution.id,
            Program.active.is_(True),
            Program.level.in_(LEVELS),
            _visible(Program),
            _visible(AdmissionStat),
            AdmissionStat.year
            == select(func.max(latest.year))
            .where(latest.program_id == Program.id, _visible(latest))
            .correlate(Program)
            .scalar_subquery(),
        )
        .correlate(Institution)
        .scalar_subquery()
    )


def _has_figures() -> Any:
    return exists(
        select(AdmissionStat.id)
        .join(Program, Program.id == AdmissionStat.program_id)
        .where(
            Program.institution_id == Institution.id,
            Program.active.is_(True),
            Program.level.in_(LEVELS),
            _visible(Program),
            _visible(AdmissionStat),
            or_(
                AdmissionStat.budget_places.is_not(None),
                AdmissionStat.paid_places.is_not(None),
                AdmissionStat.tuition.is_not(None),
                AdmissionStat.passing_score.is_not(None),
                AdmissionStat.average_score.is_not(None),
            ),
        )
    )


def _institution(session: Session, row: Institution) -> InstitutionOut:
    cache: dict[int, InstitutionOut] = session.info.setdefault("catalog_institutions", {})
    if row.id in cache:
        return cache[row.id]
    parent = session.get(Institution, row.parent_id) if row.parent_id else None
    if parent is not None and (not parent.active or not parent.published):
        parent = None
    fields = session.scalars(
        published_only(
            select(FieldOfStudy.name)
            .join(Program, Program.field_code == FieldOfStudy.code)
            .where(
                Program.institution_id == row.id,
                Program.active.is_(True),
                Program.level.in_(LEVELS),
            )
            .distinct()
            .order_by(FieldOfStudy.name)
            .limit(8),
            Program,
            FieldOfStudy,
        )
    ).all()
    result = InstitutionOut(
        id=str(row.id),
        name=row.name,
        shortName=row.short_name,
        type=row.type,
        parentId=str(parent.id) if parent else None,
        parentName=parent.name if parent else None,
        parentWebsite=(parent.website or None) if parent else None,
        cityId=str(row.city_id) if row.city_id else None,
        address=row.address,
        point=PointOut(lat=row.lat, lon=row.lon)
        if row.lat is not None and row.lon is not None
        else None,
        website=row.website,
        accredited=bool(
            session.scalar(
                published_only(
                    select(Program.id)
                    .where(
                        Program.institution_id == row.id,
                        Program.active.is_(True),
                        Program.accreditation_flag.is_(True),
                    )
                    .limit(1),
                    Program,
                )
            )
        ),
        detail="full"
        if session.scalar(select(_has_figures()).where(Institution.id == row.id))
        else "basic",
        knownDirections=list(fields),
        source=_source(session, row),
    )
    cache[row.id] = result
    return result


def _groups(session: Session, program_ids: list[int]) -> dict[int, list[ExamGroupOut]]:
    result: dict[int, list[ExamGroupOut]] = defaultdict(list)
    if not program_ids:
        return result
    rows = session.execute(
        select(ExamGroup, Subject.name, ExamGroupSubject.min_score)
        .join(ExamGroupSubject, ExamGroupSubject.group_id == ExamGroup.id)
        .join(Subject, Subject.id == ExamGroupSubject.subject_id)
        .where(ExamGroup.program_id.in_(program_ids), _visible(ExamGroup))
        .order_by(ExamGroup.program_id, ExamGroup.position, ExamGroup.id, Subject.name)
    ).all()
    current: dict[int, dict[int, ExamGroupOut]] = defaultdict(dict)
    for group, name, score in rows:
        key = _subject(name)
        if key is None:
            continue
        item = current[group.program_id].setdefault(group.id, ExamGroupOut(subjects=[]))
        if key not in item.subjects:
            item.subjects.append(key)
        if score is not None:
            item.min = item.min or {}
            item.min[key] = min(item.min.get(key, score), score)
    for program_id, groups in current.items():
        result[program_id] = list(groups.values())
    return result


def _programs(session: Session, programs: list[Program]) -> dict[str, ProgramOut]:
    if not programs:
        return {}
    ids = [program.id for program in programs]
    stats = session.scalars(
        published_only(
            select(AdmissionStat)
            .where(AdmissionStat.program_id.in_(ids))
            .order_by(
                AdmissionStat.program_id,
                AdmissionStat.study_form,
                AdmissionStat.entry_base,
                AdmissionStat.year,
            ),
            AdmissionStat,
        )
    ).all()
    by_variant: dict[tuple[int, str, str], list[AdmissionStat]] = defaultdict(list)
    for stat in stats:
        by_variant[(stat.program_id, stat.study_form, stat.entry_base)].append(stat)
    fields = {
        field.code: field.name
        for field in session.scalars(
            published_only(
                select(FieldOfStudy).where(
                    FieldOfStudy.code.in_(
                        [program.field_code for program in programs if program.field_code]
                    )
                ),
                FieldOfStudy,
            )
        )
    }
    groups = _groups(session, ids)
    result: dict[str, ProgramOut] = {}
    for program in programs:
        keys = [key for key in by_variant if key[0] == program.id]
        if not keys:
            keys = [(program.id, "full_time", "grade9" if program.level == "spo" else "any")]
        for _, form, base in keys:
            history = by_variant.get((program.id, form, base), [])
            latest = history[-1] if history else None
            variant_id = f"{program.id}-{FORMS[form]}-{base}"
            result[variant_id] = ProgramOut(
                id=variant_id,
                institutionId=str(program.institution_id),
                code=program.code,
                name=program.name,
                level=program.level,
                baseGrade=9 if base == "grade9" else 11,
                form=FORMS[form],
                years=parse_years(program.duration),
                field=fields.get(program.field_code, "") if program.field_code else "",
                spheres=spheres_for(program.code),
                scoreKind=latest.score_kind
                if latest
                else ("certificate_average" if program.level == "spo" else "exam_sum"),
                groups=groups.get(program.id, [])
                if (latest is None or latest.score_kind == "exam_sum")
                else [],
                history=[
                    YearStatOut(
                        year=s.year,
                        passing=float(s.passing_score) if s.passing_score is not None else None,
                        average=float(s.average_score) if s.average_score is not None else None,
                        places=s.budget_places,
                        paidPlaces=s.paid_places,
                        totalPlaces=s.total_places,
                        tuition=s.tuition,
                    )
                    for s in history
                ],
                tuition=latest.tuition if latest else None,
                source=_source(
                    session, latest or program, latest.source_page_id if latest else None
                ),
            )
    return result


def _base_query(
    session: Session, city_id: int | None, region: str | None
) -> tuple[Any, City | None, str | None]:
    city, user_region = _place(session, city_id, region)
    query = published_only(
        select(Institution)
        .outerjoin(City, City.id == Institution.city_id)
        .where(Institution.active.is_(True)),
        Institution,
    )
    return query, city, user_region


@router.get("/institutions")
def list_institutions(
    session: SessionDep,
    cityId: int | None = None,
    region: str | None = None,
    scope: str = "all",
    q: Annotated[str | None, Query(max_length=SEARCH_MAX_LENGTH)] = None,
    type: Annotated[list[str] | None, Query()] = None,
    base: int | None = None,
    budget: bool = False,
    sphere: Annotated[list[str] | None, Query()] = None,
    subject: Annotated[list[str] | None, Query()] = None,
    inRegion: str | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0, le=10000)] = 0,
) -> InstitutionList:
    query, city, user_region = _base_query(session, cityId, region)
    tier, distance, figures, budget_sum = (
        _tier(user_region),
        _distance(city),
        _has_figures(),
        _latest_budget(),
    )
    if user_region and scope in ("own", "near"):
        query = query.where(tier <= (0 if scope == "own" else 2))
    if type:
        query = query.where(Institution.type.in_(type))
    if inRegion:
        query = query.where(func.coalesce(Institution.region_code, City.region_code) == inRegion)
    if budget:
        query = query.where(budget_sum > 0)
    if q:
        for word in search_words(q):
            pattern = like_pattern(word)
            program_match = exists(
                published_only(
                    select(Program.id).where(
                        Program.institution_id == Institution.id,
                        Program.active.is_(True),
                        Program.level.in_(LEVELS),
                        or_(
                            Program.name.ilike(pattern, escape="\\"),
                            func.similarity(Program.name, word) > 0.2,
                        ),
                    ),
                    Program,
                )
            )
            query = query.where(
                or_(
                    func.replace(func.lower(Institution.name), "ё", "е").ilike(
                        pattern, escape="\\"
                    ),
                    func.replace(func.lower(Institution.short_name), "ё", "е").ilike(
                        pattern, escape="\\"
                    ),
                    City.name_normalized.ilike(pattern, escape="\\"),
                    func.similarity(Institution.name, word) > 0.2,
                    func.similarity(Institution.short_name, word) > 0.2,
                    program_match,
                )
            )
    if base or sphere or subject:
        matching = published_only(
            select(Program.id).where(
                Program.institution_id == Institution.id,
                Program.active.is_(True),
                Program.level.in_(LEVELS),
            ),
            Program,
        )
        if base:
            matching = matching.where(
                or_(
                    exists(
                        published_only(
                            select(AdmissionStat.id).where(
                                AdmissionStat.program_id == Program.id,
                                AdmissionStat.entry_base.in_(
                                    ("grade9",) if base == 9 else ("grade11", "any")
                                ),
                            ),
                            AdmissionStat,
                        )
                    ),
                    and_(
                        ~exists(
                            published_only(
                                select(AdmissionStat.id).where(
                                    AdmissionStat.program_id == Program.id
                                ),
                                AdmissionStat,
                            )
                        ),
                        (Program.level == "spo" if base == 9 else Program.level != "spo"),
                    ),
                )
            )
        if sphere:
            prefixes = [
                f"{number:02d}" for number, values in SPHERES.items() if set(values) & set(sphere)
            ]
            matching = matching.where(func.left(Program.code, 2).in_(prefixes))
        if subject:
            matching = matching.where(
                exists(
                    published_only(
                        select(ExamGroup.id)
                        .join(ExamGroupSubject, ExamGroupSubject.group_id == ExamGroup.id)
                        .join(Subject, Subject.id == ExamGroupSubject.subject_id)
                        .where(ExamGroup.program_id == Program.id, _subject_matches(subject)),
                        ExamGroup,
                    )
                )
            )
        query = query.where(exists(matching))
    total = session.scalar(select(func.count()).select_from(query.order_by(None).subquery())) or 0
    rows = session.execute(
        query.add_columns(
            tier.label("tier"),
            distance.label("distance"),
            figures.label("figures"),
            budget_sum.label("budget"),
        )
        .order_by(tier, distance.nulls_last(), figures.desc(), Institution.name, Institution.id)
        .limit(limit)
        .offset(offset)
    ).all()
    items = []
    for institution, rank, km, _, places in rows:
        count = (
            session.scalar(
                published_only(
                    select(func.count(Program.id)).where(
                        Program.institution_id == institution.id,
                        Program.active.is_(True),
                        Program.level.in_(LEVELS),
                    ),
                    Program,
                )
            )
            or 0
        )
        items.append(
            InstitutionSummary(
                institution=_institution(session, institution),
                city=_city(session, institution),
                tier=rank,
                distanceKm=round(km, 1) if km is not None else None,
                programCount=count,
                budgetPlaces=int(places),
            )
        )
    return InstitutionList(total=total, items=items)


@router.get("/institutions/{institution_id}")
def get_institution(institution_id: int, session: SessionDep) -> InstitutionDetail:
    institution = session.scalar(
        published_only(
            select(Institution).where(
                Institution.id == institution_id, Institution.active.is_(True)
            ),
            Institution,
        )
    )
    if institution is None:
        raise ApiError(404, "institution_not_found", "Учебное заведение не найдено")
    programs = session.scalars(
        published_only(
            select(Program)
            .where(
                Program.institution_id == institution_id,
                Program.active.is_(True),
                Program.level.in_(LEVELS),
            )
            .order_by(Program.name, Program.id),
            Program,
        )
    ).all()
    return InstitutionDetail(
        institution=_institution(session, institution),
        city=_city(session, institution),
        programs=list(_programs(session, list(programs)).values()),
    )


def _variants() -> Any:
    stats = (
        select(
            AdmissionStat.program_id.label("program_id"),
            AdmissionStat.study_form.label("form"),
            AdmissionStat.entry_base.label("base"),
        )
        .where(_visible(AdmissionStat))
        .distinct()
    )
    fallback = published_only(
        select(
            Program.id.label("program_id"),
            literal("full_time").label("form"),
            case((Program.level == "spo", "grade9"), else_="any").label("base"),
        ).where(
            ~exists(
                published_only(
                    select(AdmissionStat.id).where(AdmissionStat.program_id == Program.id),
                    AdmissionStat,
                )
            )
        ),
        Program,
    )
    return union_all(stats, fallback).subquery()


@router.get("/programs")
def list_programs(
    session: SessionDep,
    cityId: int | None = None,
    region: str | None = None,
    scope: str = "all",
    level: str = "any",
    base: int | None = None,
    budget: bool = False,
    form: str | None = None,
    subject: Annotated[list[str] | None, Query()] = None,
    inRegion: str | None = None,
    limit: Annotated[int, Query(ge=1, le=1000)] = 300,
) -> ProgramList:
    variants = _variants()
    query, city, user_region = _base_query(session, cityId, region)
    tier, distance = _tier(user_region), _distance(city)
    query = (
        query.join(Program, Program.institution_id == Institution.id)
        .join(variants, variants.c.program_id == Program.id)
        .where(Program.active.is_(True), Program.level.in_(LEVELS), _visible(Program))
    )
    if level == "university":
        query = query.where(Program.level.in_(("bachelor", "specialist")))
    elif level == "college":
        query = query.where(Program.level == "spo")
    if base:
        query = query.where(
            variants.c.base == "grade9" if base == 9 else variants.c.base.in_(("grade11", "any"))
        )
    if form:
        query = query.where(variants.c.form == REVERSE_FORMS.get(form, form))
    if inRegion:
        query = query.where(func.coalesce(Institution.region_code, City.region_code) == inRegion)
    if user_region and scope in ("own", "near"):
        query = query.where(tier <= (0 if scope == "own" else 2))
    if city is not None and scope == "city":
        query = query.where(Institution.city_id == city.id)
    latest = aliased(AdmissionStat)
    latest_year = (
        select(func.max(latest.year))
        .where(
            latest.program_id == Program.id,
            latest.study_form == variants.c.form,
            latest.entry_base == variants.c.base,
            _visible(latest),
        )
        .correlate(Program, variants)
        .scalar_subquery()
    )
    latest_stat = published_only(
        select(AdmissionStat.id).where(
            AdmissionStat.program_id == Program.id,
            AdmissionStat.study_form == variants.c.form,
            AdmissionStat.entry_base == variants.c.base,
            AdmissionStat.year == latest_year,
        ),
        AdmissionStat,
    )
    has_history = exists(latest_stat)
    if budget:
        query = query.where(exists(latest_stat.where(AdmissionStat.budget_places > 0)))
    if subject:
        missing = published_only(
            select(ExamGroup.id).where(
                ExamGroup.program_id == Program.id,
                ~exists(
                    select(ExamGroupSubject.group_id)
                    .join(Subject, Subject.id == ExamGroupSubject.subject_id)
                    .where(
                        ExamGroupSubject.group_id == ExamGroup.id,
                        _subject_matches(subject, include_special=True),
                    )
                ),
            ),
            ExamGroup,
        )
        query = query.where(~exists(missing))
    total = session.scalar(select(func.count()).select_from(query.order_by(None).subquery())) or 0
    rows = session.execute(
        query.add_columns(
            Program,
            variants.c.form,
            variants.c.base,
            tier.label("tier"),
            distance.label("distance"),
            has_history.label("history"),
        )
        .order_by(tier, distance.nulls_last(), has_history.desc(), Program.name, Program.id)
        .limit(limit)
    ).all()
    output = _programs(session, list({program.id: program for _, program, *_ in rows}.values()))
    items = []
    for institution, program, study_form, entry_base, rank, km, _ in rows:
        key = f"{program.id}-{FORMS[study_form]}-{entry_base}"
        item = output.get(key)
        if item:
            items.append(
                ProgramItem(
                    program=item,
                    institution=_institution(session, institution),
                    city=_city(session, institution),
                    tier=rank,
                    distanceKm=round(km, 1) if km is not None else None,
                )
            )
    return ProgramList(total=total, items=items)


@router.get("/programs/{variant_id}")
def get_program(variant_id: str, session: SessionDep) -> ProgramDetail:
    parts = variant_id.split("-")
    if (
        len(parts) != 3
        or not parts[0].isdigit()
        or parts[1] not in REVERSE_FORMS
        or parts[2] not in ("grade9", "grade11", "any")
    ):
        raise ApiError(404, "program_not_found", "Программа не найдена")
    program = session.scalar(
        published_only(
            select(Program).where(
                Program.id == int(parts[0]), Program.active.is_(True), Program.level.in_(LEVELS)
            ),
            Program,
        )
    )
    if program is None:
        raise ApiError(404, "program_not_found", "Программа не найдена")
    institution = session.scalar(
        published_only(
            select(Institution).where(
                Institution.id == program.institution_id, Institution.active.is_(True)
            ),
            Institution,
        )
    )
    if institution is None:
        raise ApiError(404, "program_not_found", "Программа не найдена")
    output = _programs(session, [program]).get(variant_id)
    if output is None:
        raise ApiError(404, "program_not_found", "Программа не найдена")
    return ProgramDetail(
        program=output,
        institution=_institution(session, institution),
        city=_city(session, institution),
    )
