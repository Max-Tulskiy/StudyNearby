from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func, literal_column, or_, select
from sqlalchemy.orm import Session, aliased

from app.catalog.models import Institution
from app.db import get_session
from app.errors import ERROR_RESPONSES, ApiError
from app.geography.models import City, Region, RegionBorder, RegionHub
from app.provenance import published_only

router = APIRouter(prefix="/api", tags=["geography"], responses=ERROR_RESPONSES)

SessionDep = Annotated[Session, Depends(get_session)]


def normalize_name(name: str) -> str:
    """Search form of a name: lower case, "ё" equal to "е" (as stored in `name_normalized`)."""
    return name.strip().lower().replace("ё", "е")


class RegionOut(BaseModel):
    code: str
    name: str
    neighbors: list[str]
    hubs: list[str]


class CityContractOut(BaseModel):
    id: str
    name: str
    regionCode: str
    regionName: str
    lat: float
    lon: float


def city_contract(city: City, region_name: str) -> CityContractOut:
    return CityContractOut(
        id=str(city.id),
        name=city.name,
        regionCode=city.region_code,
        regionName=region_name,
        lat=city.lat,
        lon=city.lon,
    )


@router.get("/regions")
def list_regions(session: SessionDep) -> list[RegionOut]:
    neighbors: dict[str, list[str]] = {}
    for border in session.scalars(select(RegionBorder).order_by(RegionBorder.neighbour_code)):
        neighbors.setdefault(border.region_code, []).append(border.neighbour_code)
    hubs: dict[str, list[str]] = {}
    for hub in session.scalars(select(RegionHub).order_by(RegionHub.hub_code)):
        hubs.setdefault(hub.region_code, []).append(hub.hub_code)
    regions = session.scalars(select(Region).order_by(Region.name))
    return [
        RegionOut(
            code=r.code,
            name=r.name,
            neighbors=neighbors.get(r.code, []),
            hubs=hubs.get(r.code, []),
        )
        for r in regions
    ]


@router.get("/regions/{code}/cities")
def list_region_cities(code: str, session: SessionDep) -> list[CityContractOut]:
    region = session.get(Region, code)
    if region is None:
        raise ApiError(404, "region_not_found", "Регион не найден")
    cities = session.scalars(
        select(City).where(City.region_code == code).order_by(City.population.desc(), City.name)
    )
    return [city_contract(c, region.name) for c in cities]


@router.get("/cities")
def search_cities(
    session: SessionDep,
    q: Annotated[str, Query(min_length=2, max_length=100)],
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
) -> list[CityContractOut]:
    """Typo-tolerant search: prefix matches first, then trigram similarity, then size."""
    needle = normalize_name(q)
    prefix = needle.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
    similarity = func.similarity(City.name_normalized, needle)
    rows = session.execute(
        select(City, Region.name)
        .join(Region, Region.code == City.region_code)
        .where(or_(City.name_normalized.op("%")(needle), City.name_normalized.like(prefix)))
        .order_by(
            City.name_normalized.like(prefix).desc(),
            similarity.desc(),
            City.population.desc(),
            City.name,
        )
        .limit(limit)
    ).all()
    return [city_contract(city, region_name) for city, region_name in rows]


@router.get("/cities/nearest")
def nearest_city(
    session: SessionDep,
    lat: Annotated[float, Query(ge=-90, le=90)],
    lon: Annotated[float, Query(ge=-180, le=180)],
) -> CityContractOut:
    distance = func.ST_Distance(
        literal_column("cities.location"),
        func.ST_GeogFromText(func.concat("SRID=4326;POINT(", lon, " ", lat, ")")),
    )
    row = session.execute(
        select(City, Region.name).join(Region).order_by(distance).limit(1)
    ).first()
    if row is None:
        raise ApiError(404, "city_not_found", "Город не найден")
    return city_contract(*row)


@router.get("/cities/{city_id}/stats")
def city_stats(city_id: int, session: SessionDep) -> dict[str, int]:
    city = session.get(City, city_id)
    if city is None:
        raise ApiError(404, "city_not_found", "Город не найден")
    near = (
        select(RegionBorder.neighbour_code.label("code"))
        .where(RegionBorder.region_code == city.region_code)
        .union(select(RegionHub.hub_code).where(RegionHub.region_code == city.region_code))
    )
    institution_city = aliased(City)
    actual_region = func.coalesce(Institution.region_code, institution_city.region_code)
    base = published_only(
        select(func.count(Institution.id))
        .outerjoin(institution_city, institution_city.id == Institution.city_id)
        .where(Institution.active.is_(True)),
        Institution,
    )
    return {
        "inCity": session.scalar(base.where(Institution.city_id == city.id)) or 0,
        "inRegion": session.scalar(base.where(actual_region == city.region_code)) or 0,
        "inNear": session.scalar(base.where(actual_region.in_(near))) or 0,
    }


@router.get("/cities/{city_id}")
def get_city(city_id: int, session: SessionDep) -> CityContractOut:
    row = session.execute(select(City, Region.name).join(Region).where(City.id == city_id)).first()
    if row is None:
        raise ApiError(404, "city_not_found", "Город не найден")
    return city_contract(*row)
