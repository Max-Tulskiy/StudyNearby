from app.catalog.api import _subject
from app.catalog.parsing import parse_years
from app.catalog.spheres import spheres_for


def test_spheres_cover_the_contract() -> None:
    assert spheres_for("01.03.01") == ["it", "eng"]
    assert spheres_for("09.02.07") == ["it"]
    assert spheres_for("31.05.01") == ["med"]
    assert spheres_for("44.03.01") == ["edu"]
    assert spheres_for("55.03.01") == ["art"]
    assert spheres_for("unknown") == []


def test_duration_parser() -> None:
    assert parse_years("") is None
    assert parse_years("4 года") == 4
    assert parse_years("3 года 10 месяцев") == 3.8
    assert parse_years("4") == 4
    assert parse_years("unknown") is None


def test_foreign_languages_merge() -> None:
    assert _subject("Английский язык") == "eng"
    assert _subject("Немецкий язык") == "eng"
    assert _subject("Творческое испытание") == "creative"
