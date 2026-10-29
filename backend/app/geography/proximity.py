"""Proximity between a student and an institution. Pure functions, no database."""

import math
from collections.abc import Callable, Mapping, Set
from dataclasses import dataclass

EARTH_RADIUS_KM = 6371.0088
TIER_SAME_REGION = 0
TIER_BORDERING = 1
TIER_HUB = 2
TIER_FAR = 3


@dataclass(frozen=True)
class Point:
    lat: float
    lon: float


def distance_km(a: Point | None, b: Point | None) -> float | None:
    """Great-circle distance; None when a point is unknown (never 0 by accident)."""
    if a is None or b is None:
        return None
    lat1, lat2 = math.radians(a.lat), math.radians(b.lat)
    d_lat = lat2 - lat1
    d_lon = math.radians(b.lon - a.lon)
    h = math.sin(d_lat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(d_lon / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(math.sqrt(h))


def proximity_tier(
    user_region: str,
    institution_region: str,
    borders: Mapping[str, Set[str]],
    hubs: Mapping[str, Set[str]],
) -> int:
    """0 same region, 1 bordering, 2 designated hub, 3 anything else (lowest wins)."""
    if user_region == institution_region:
        return TIER_SAME_REGION
    if institution_region in borders.get(user_region, ()):
        return TIER_BORDERING
    if institution_region in hubs.get(user_region, ()):
        return TIER_HUB
    return TIER_FAR


def order_by_proximity[T](
    items: list[T],
    *,
    tier: Callable[[T], int],
    point: Callable[[T], Point | None],
    name: Callable[[T], str],
    user_city: Point | None,
) -> list[T]:
    """Tier first; inside a tier by distance when the user's city is known, else by name.

    Items whose own point is unknown go after the located ones of the same tier.
    """

    def key(item: T) -> tuple[int, int, float, str]:
        if user_city is None:
            return (tier(item), 0, 0.0, name(item))
        distance = distance_km(user_city, point(item))
        return (tier(item), 0 if distance is not None else 1, distance or 0.0, name(item))

    return sorted(items, key=key)
