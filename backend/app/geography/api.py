from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.db import get_session
from app.errors import ApiError
from app.geography.dataset import normalize_name
from app.geography.models import City, Region, RegionBorder, RegionHub

router = APIRouter(prefix="/api", tags=["geography"])

SessionDep = Annotated[Session, Depends(get_session)]


class RegionOut(BaseModel):
    code: str
    name: str
    neighbors: list[str]
    hubs: list[str]


class CityOut(BaseModel):
    id: int
    name: str
    region_code: str
    region_name: str
    lat: float
    lon: float


def _city_out(city: City, region_name: str) -> CityOut:
    return CityOut(
        id=city.id,
        name=city.name,
        region_code=city.region_code,
        region_name=region_name,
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
def list_region_cities(code: str, session: SessionDep) -> list[CityOut]:
    region = session.get(Region, code)
    if region is None:
        raise ApiError(404, "region_not_found", "Регион не найден")
    cities = session.scalars(
        select(City).where(City.region_code == code).order_by(City.population.desc(), City.name)
    )
    return [_city_out(c, region.name) for c in cities]


@router.get("/cities")
def search_cities(
    session: SessionDep,
    q: Annotated[str, Query(min_length=2, max_length=100)],
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
) -> list[CityOut]:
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
    return [_city_out(city, region_name) for city, region_name in rows]
