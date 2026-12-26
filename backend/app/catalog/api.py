"""Published institution and programme catalogue."""

from collections import defaultdict
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import and_, case, exists, func, literal, or_, select, true
from sqlalchemy.orm import Session

from app.admissions.models import AdmissionStat, ExamGroup, ExamGroupSubject, SourcePage, Subject
from app.catalog.models import FieldOfStudy, Institution, Program, Source
from app.catalog.parsing import parse_years
from app.catalog.spheres import SPHERES, spheres_for
from app.db import get_session
from app.errors import ERROR_RESPONSES, ApiError
from app.geography.api import CityContractOut, city_contract
from app.geography.models import City, Region, RegionBorder, RegionHub
from app.provenance import ProvenanceMixin, published_only

router = APIRouter(prefix="/api", tags=["catalog"], responses=ERROR_RESPONSES)
SessionDep = Annotated[Session, Depends(get_session)]
LEVELS = ("spo", "bachelor", "specialist")
# Every search word adds a programme lookup and several fuzzy predicates, so the length of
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


def _sources(session: Session, source_ids: set[int]) -> dict[int, Source]:
    if not source_ids:
        return {}
    return {row.id: row for row in session.scalars(select(Source).where(Source.id.in_(source_ids)))}


def _source(
    row: ProvenanceMixin, sources: dict[int, Source], page: SourcePage | None = None
) -> SourceOut:
    source = sources.get(row.source_id) if row.source_id else None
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


def _cities(session: Session, institutions: list[Institution]) -> dict[int | None, CityContractOut]:
    ids = {row.city_id for row in institutions if row.city_id is not None}
    if not ids:
        return {}
    return {
        city.id: city_contract(city, region_name)
        for city, region_name in session.execute(
            select(City, Region.name).join(Region).where(City.id.in_(ids))
        )
    }


def _catalog_program() -> Any:
    return and_(Program.active.is_(True), Program.level.in_(LEVELS), _visible(Program))


def _latest_budget(institution_ids: list[int] | None = None) -> Any:
    # Include every variant in each programme's latest visible year.
    latest = (
        select(
            Program.institution_id,
            AdmissionStat.budget_places,
            func.rank()
            .over(partition_by=Program.id, order_by=AdmissionStat.year.desc())
            .label("year_rank"),
        )
        .join(Program, Program.id == AdmissionStat.program_id)
        .where(_catalog_program(), _visible(AdmissionStat))
    )
    if institution_ids is not None:
        latest = latest.where(Program.institution_id.in_(institution_ids))
    stats = latest.subquery()
    return (
        select(stats.c.institution_id, func.sum(stats.c.budget_places).label("places"))
        .where(stats.c.year_rank == 1)
        .group_by(stats.c.institution_id)
    )


def _figure_institutions() -> Any:
    return (
        select(Program.institution_id)
        .select_from(AdmissionStat)
        .join(Program, Program.id == AdmissionStat.program_id)
        .where(
            _catalog_program(),
            _visible(AdmissionStat),
            or_(
                AdmissionStat.budget_places.is_not(None),
                AdmissionStat.paid_places.is_not(None),
                AdmissionStat.tuition.is_not(None),
                AdmissionStat.passing_score.is_not(None),
                AdmissionStat.average_score.is_not(None),
            ),
        )
        .distinct()
    )


def _institution_directions(session: Session, ids: list[int]) -> dict[int, list[str]]:
    names = (
        select(Program.institution_id, FieldOfStudy.name)
        .join(Program, Program.field_code == FieldOfStudy.code)
        .where(Program.institution_id.in_(ids), _catalog_program(), _visible(FieldOfStudy))
        .distinct()
        .subquery()
    )
    ranked = select(
        names.c.institution_id,
        names.c.name,
        func.row_number()
        .over(partition_by=names.c.institution_id, order_by=names.c.name)
        .label("position"),
    ).subquery()
    result: dict[int, list[str]] = defaultdict(list)
    for institution_id, name in session.execute(
        select(ranked.c.institution_id, ranked.c.name)
        .where(ranked.c.position <= 8)
        .order_by(ranked.c.institution_id, ranked.c.position)
    ):
        result[institution_id].append(name)
    return result


def _institution_programs(session: Session, ids: list[int]) -> dict[int, tuple[int, bool]]:
    if not ids:
        return {}
    return {
        institution_id: (count, accredited)
        for institution_id, count, accredited in session.execute(
            select(
                Program.institution_id,
                func.count().filter(Program.level.in_(LEVELS)),
                func.bool_or(Program.accreditation_flag.is_(True)),
            )
            .where(Program.institution_id.in_(ids), Program.active.is_(True), _visible(Program))
            .group_by(Program.institution_id)
        )
    }


def _institutions(
    session: Session,
    institutions: list[Institution],
    programs: dict[int, tuple[int, bool]],
    figures: set[int] | None = None,
) -> dict[int, InstitutionOut]:
    if not institutions:
        return {}
    ids = [row.id for row in institutions]
    parent_ids = {row.parent_id for row in institutions if row.parent_id}
    parents = (
        {
            parent.id: parent
            for parent in session.scalars(
                select(Institution).where(
                    Institution.id.in_(parent_ids),
                    Institution.active.is_(True),
                    Institution.published.is_(True),
                )
            )
        }
        if parent_ids
        else {}
    )
    fields = _institution_directions(session, ids)
    if figures is None:
        figures = set(
            session.scalars(_figure_institutions().where(Program.institution_id.in_(ids)))
        )
    sources = _sources(session, {row.source_id for row in institutions if row.source_id})
    return {
        row.id: _institution(
            row,
            parents.get(row.parent_id) if row.parent_id else None,
            fields.get(row.id, []),
            programs.get(row.id, (0, False))[1],
            row.id in figures,
            _source(row, sources),
        )
        for row in institutions
    }


def _institution(
    row: Institution,
    parent: Institution | None,
    fields: list[str],
    accredited: bool,
    figures: bool,
    source: SourceOut,
) -> InstitutionOut:
    return InstitutionOut(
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
        accredited=accredited,
        detail="full" if figures else "basic",
        knownDirections=fields,
        source=source,
    )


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
    by_program: dict[int, dict[tuple[str, str], list[AdmissionStat]]] = defaultdict(dict)
    for stat in stats:
        by_program[stat.program_id].setdefault((stat.study_form, stat.entry_base), []).append(stat)
    latest_stats = [
        history[-1] for variants in by_program.values() for history in variants.values()
    ]
    source_ids = {row.source_id for row in programs if row.source_id}
    source_ids.update(row.source_id for row in latest_stats if row.source_id)
    sources = _sources(session, source_ids)
    page_ids = {stat.source_page_id for stat in latest_stats if stat.source_page_id}
    pages = (
        {
            page.id: page
            for page in session.scalars(select(SourcePage).where(SourcePage.id.in_(page_ids)))
        }
        if page_ids
        else {}
    )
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
        variants = by_program.get(program.id)
        if not variants:
            variants = {("full_time", "grade9" if program.level == "spo" else "any"): []}
        for (form, base), history in variants.items():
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
                    latest or program,
                    sources,
                    pages.get(latest.source_page_id) if latest and latest.source_page_id else None,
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
    tier = _tier(user_region)
    budget_sum = literal(None)
    if user_region and scope in ("own", "near"):
        query = query.where(tier <= (0 if scope == "own" else 2))
    if type:
        query = query.where(Institution.type.in_(type))
    if inRegion:
        query = query.where(func.coalesce(Institution.region_code, City.region_code) == inRegion)
    if budget:
        budgets = _latest_budget().subquery()
        budget_sum = budgets.c.places
        query = query.join(budgets, budgets.c.institution_id == Institution.id)
        query = query.where(budget_sum > 0)
    if q:
        # Materialize the distinct names before applying fuzzy predicates.
        names = (
            select(Program.name)
            .where(_catalog_program())
            .distinct()
            .cte("program_names")
            .prefix_with("MATERIALIZED")
        )
        for word in search_words(q):
            pattern = like_pattern(word)
            matching_names = select(names.c.name).where(
                or_(
                    names.c.name.ilike(pattern, escape="\\"),
                    func.similarity(names.c.name, word) > 0.2,
                )
            )
            matching_institutions = (
                select(Program.institution_id)
                .where(_catalog_program(), Program.name.in_(matching_names))
                .distinct()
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
                    Institution.id.in_(matching_institutions),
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
    matching_ids = query.with_only_columns(
        Institution.id, tier.label("tier"), budget_sum.label("budget")
    ).cte("matching_institutions")
    total = select(func.count().label("total")).select_from(matching_ids).subquery()
    distance = _distance(city).label("distance")
    figures = Institution.id.in_(_figure_institutions()).label("figures")
    page = (
        select(
            Institution.id,
            Institution.name,
            matching_ids.c.tier,
            distance,
            figures,
            matching_ids.c.budget,
        )
        .join(matching_ids, matching_ids.c.id == Institution.id)
        .outerjoin(City, City.id == Institution.city_id)
        .order_by(
            matching_ids.c.tier,
            distance.nulls_last(),
            figures.desc(),
            Institution.name,
            Institution.id,
        )
        .limit(limit)
        .offset(offset)
        .subquery()
    )
    # The count still has one row when the requested offset is past the end.
    rows = session.execute(
        select(
            total.c.total, Institution, page.c.tier, page.c.distance, page.c.figures, page.c.budget
        )
        .select_from(total)
        .outerjoin(page, true())
        .outerjoin(Institution, Institution.id == page.c.id)
        .order_by(
            page.c.tier, page.c.distance.nulls_last(), page.c.figures.desc(), page.c.name, page.c.id
        )
    ).all()
    institutions = [row[1] for row in rows if row[1] is not None]
    ids = [row.id for row in institutions]
    program_info = _institution_programs(session, ids)
    output = _institutions(
        session, institutions, program_info, {row[1].id for row in rows if row.figures}
    )
    cities = _cities(session, institutions)
    budgets_by_id = dict(session.execute(_latest_budget(ids)).all()) if ids and not budget else {}
    return InstitutionList(
        total=rows[0].total,
        items=[
            InstitutionSummary(
                institution=output[institution.id],
                city=cities.get(institution.city_id),
                tier=rank,
                distanceKm=round(km, 1) if km is not None else None,
                programCount=program_info.get(institution.id, (0, False))[0],
                budgetPlaces=int((places if budget else budgets_by_id.get(institution.id)) or 0),
            )
            for _, institution, rank, km, _, places in rows
            if institution is not None
        ],
    )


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
        institution=_institutions(
            session, [institution], _institution_programs(session, [institution.id])
        )[institution.id],
        city=_cities(session, [institution]).get(institution.city_id),
        programs=list(_programs(session, list(programs)).values()),
    )


def _variants(budget: bool) -> Any:
    keys = (AdmissionStat.program_id, AdmissionStat.study_form, AdmissionStat.entry_base)
    stats = select(*keys).where(_visible(AdmissionStat))
    if budget:
        latest_year = func.max(AdmissionStat.year)
        latest_budget_year = latest_year.filter(AdmissionStat.budget_places > 0)
        return stats.group_by(*keys).having(latest_budget_year == latest_year).subquery()
    return stats.distinct().subquery()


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
    places, city, user_region = _base_query(session, cityId, region)
    tier, distance = _tier(user_region), _distance(city)
    if inRegion:
        places = places.where(func.coalesce(Institution.region_code, City.region_code) == inRegion)
    if user_region and scope in ("own", "near"):
        places = places.where(tier <= (0 if scope == "own" else 2))
    if city is not None and scope == "city":
        places = places.where(Institution.city_id == city.id)
    locations = places.with_only_columns(
        Institution.id, tier.label("tier"), distance.label("distance")
    ).cte("locations")
    if city is not None:
        # Distance depends on the institution, so calculate it before joining programmes.
        locations = locations.prefix_with("MATERIALIZED")

    variants = _variants(budget)
    study_form = func.coalesce(variants.c.study_form, "full_time")
    entry_base = func.coalesce(
        variants.c.entry_base, case((Program.level == "spo", "grade9"), else_="any")
    )
    has_history = variants.c.program_id.is_not(None)
    query = (
        select(
            Program.id,
            study_form.label("form"),
            entry_base.label("base"),
            locations.c.tier,
            locations.c.distance,
            func.count().over().label("total"),
        )
        .join(locations, locations.c.id == Program.institution_id)
        .join(variants, variants.c.program_id == Program.id, isouter=not budget)
        .where(_catalog_program())
    )
    if level == "university":
        query = query.where(Program.level.in_(("bachelor", "specialist")))
    elif level == "college":
        query = query.where(Program.level == "spo")
    if base:
        query = query.where(
            entry_base == "grade9" if base == 9 else entry_base.in_(("grade11", "any"))
        )
    if form:
        query = query.where(study_form == REVERSE_FORMS.get(form, form))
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
    page = (
        query.add_columns(Program.name.label("name"), has_history.label("history"))
        .order_by(
            locations.c.tier,
            locations.c.distance.nulls_last(),
            has_history.desc(),
            Program.name,
            Program.id,
            # Variants of the same programme otherwise tie at the page boundary.
            study_form,
            entry_base,
        )
        .limit(limit)
        .subquery()
    )
    rows = session.execute(
        select(
            Program,
            Institution,
            page.c.form,
            page.c.base,
            page.c.tier,
            page.c.distance,
            page.c.total,
        )
        .select_from(page)
        .join(Program, Program.id == page.c.id)
        .join(Institution, Institution.id == Program.institution_id)
        .order_by(
            page.c.tier,
            page.c.distance.nulls_last(),
            page.c.history.desc(),
            page.c.name,
            page.c.id,
            page.c.form,
            page.c.base,
        )
    ).all()
    if not rows:
        return ProgramList(total=0, items=[])
    programs = {program.id: program for program, *_ in rows}
    institutions = {institution.id: institution for _, institution, *_ in rows}
    institution_rows = list(institutions.values())
    institution_output = _institutions(
        session, institution_rows, _institution_programs(session, list(institutions))
    )
    cities = _cities(session, institution_rows)
    output = _programs(session, list(programs.values()))
    items = []
    for program, institution, form, base, rank, km, _ in rows:
        key = f"{program.id}-{FORMS[form]}-{base}"
        item = output.get(key)
        if item:
            items.append(
                ProgramItem(
                    program=item,
                    institution=institution_output[institution.id],
                    city=cities.get(institution.city_id),
                    tier=rank,
                    distanceKm=round(km, 1) if km is not None else None,
                )
            )
    return ProgramList(total=rows[0].total, items=items)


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
        institution=_institutions(
            session, [institution], _institution_programs(session, [institution.id])
        )[institution.id],
        city=_cities(session, [institution]).get(institution.city_id),
    )
