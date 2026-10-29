import pytest

from app.geography.proximity import (
    Point,
    distance_km,
    order_by_proximity,
    proximity_tier,
)

BORDERS = {
    "RU-KLU": {"RU-TUL", "RU-MOS"},
    "RU-TUL": {"RU-KLU"},
    "RU-MOS": {"RU-KLU"},
}
HUBS = {"RU-KLU": {"RU-MOW", "RU-MOS"}}  # RU-MOS is both a neighbour and a hub

KALUGA = Point(54.53063, 36.27)
OBNINSK = Point(55.10993, 36.61238)


def test_tier_0_same_region() -> None:
    assert proximity_tier("RU-KLU", "RU-KLU", BORDERS, HUBS) == 0


def test_tier_1_bordering_region() -> None:
    assert proximity_tier("RU-KLU", "RU-TUL", BORDERS, HUBS) == 1


def test_tier_2_hub_that_does_not_border() -> None:
    assert proximity_tier("RU-KLU", "RU-MOW", BORDERS, HUBS) == 2


def test_tier_3_far_region() -> None:
    assert proximity_tier("RU-KLU", "RU-TA", BORDERS, HUBS) == 3


def test_lowest_tier_wins_when_neighbour_is_also_hub() -> None:
    assert proximity_tier("RU-KLU", "RU-MOS", BORDERS, HUBS) == 1


def test_unknown_user_region_is_far() -> None:
    assert proximity_tier("RU-XXX", "RU-TUL", BORDERS, HUBS) == 3


def test_distance_kaluga_obninsk_matches_known_value() -> None:
    # Reference value from PostGIS ST_DistanceSphere on the same coordinates (68.047 km).
    distance = distance_km(KALUGA, OBNINSK)
    assert distance is not None
    assert distance == pytest.approx(68.05, abs=0.1)


def test_distance_to_self_is_zero() -> None:
    assert distance_km(KALUGA, KALUGA) == pytest.approx(0.0, abs=1e-9)


def test_distance_unknown_when_a_point_is_missing() -> None:
    assert distance_km(KALUGA, None) is None
    assert distance_km(None, KALUGA) is None


ITEMS = [
    ("Дальний", "RU-TA", Point(55.79, 49.12)),
    ("Тульский", "RU-TUL", Point(54.19, 37.62)),
    ("Обнинский", "RU-KLU", OBNINSK),
    ("Калужский", "RU-KLU", KALUGA),
    ("Без координат", "RU-KLU", None),
    ("А-соседний", "RU-MOS", Point(55.91, 37.85)),
]


def _order(user_city: Point | None) -> list[str]:
    ordered = order_by_proximity(
        ITEMS,
        tier=lambda item: proximity_tier("RU-KLU", item[1], BORDERS, HUBS),
        point=lambda item: item[2],
        name=lambda item: item[0],
        user_city=user_city,
    )
    return [item[0] for item in ordered]


def test_order_by_distance_when_city_known() -> None:
    assert _order(KALUGA) == [
        "Калужский",  # tier 0, distance 0
        "Обнинский",  # tier 0, nearer than the one without coordinates
        "Без координат",  # tier 0, unknown distance goes last in the tier
        "Тульский",  # tier 1: Tula is nearer to Kaluga than the Moscow-region town
        "А-соседний",
        "Дальний",  # tier 3
    ]


def test_order_by_name_when_only_region_known() -> None:
    assert _order(None) == [
        "Без координат",
        "Калужский",
        "Обнинский",  # tier 0 sorted by name
        "А-соседний",
        "Тульский",  # tier 1 sorted by name
        "Дальний",
    ]
