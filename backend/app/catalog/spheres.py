"""Speciality code to the catalogue's broad areas."""

import re

SPHERES: dict[int, tuple[str, ...]] = {
    **{i: ("it", "eng") for i in (1, 2, 3)},  # mathematics and physics also underpin engineering
    **{i: ("bio",) for i in (5, 6, 35, 36)},
    **{i: ("eng",) for i in (7, 8, *range(11, 30))},
    9: ("it",),
    10: ("it",),
    **{i: ("med",) for i in range(31, 35)},
    37: ("edu",),
    38: ("eco",),
    39: ("service",),
    40: ("law",),
    41: ("law",),
    42: ("media",),
    43: ("service",),
    44: ("edu",),
    45: ("lang",),
    46: ("lang",),
    47: ("art",),
    48: ("art",),
    49: ("sport",),
    **{i: ("art",) for i in range(50, 56)},
}


def spheres_for(code: str) -> list[str]:
    """Return areas in stable order; unknown codes have none."""
    match = re.match(r"^\s*(\d{2})", code)
    return list(SPHERES.get(int(match.group(1)), ())) if match else []
