"""Parsing of free-text programme duration."""

import re


def parse_years(duration: str) -> float | None:
    """Convert years and months to years rounded to one decimal place."""
    value = duration.strip().lower()
    if not value:
        return None
    if value.isdigit():
        return float(value)
    years = re.search(r"(\d+)\s*(?:года|год|лет)", value)
    months = re.search(r"(\d+)\s*(?:месяц|месяца|месяцев|мес)", value)
    if years is None and months is None:
        return None
    return round(
        (int(years.group(1)) if years else 0) + (int(months.group(1)) if months else 0) / 12, 1
    )
