"""Property-based fuzzing of the code that reads untrusted text: search queries from users, and
programme durations as institutions write them. Each property must hold for any input, not just
the examples in the other tests. HYPOTHESIS_PROFILE=nightly runs many more cases."""

import os
import re

from hypothesis import given, settings
from hypothesis import strategies as st

from app.catalog.api import SEARCH_MAX_WORDS, like_pattern, search_words
from app.catalog.parsing import parse_years
from app.geography.api import normalize_name

settings.register_profile("nightly", max_examples=5000)
settings.load_profile(os.environ.get("HYPOTHESIS_PROFILE", "default"))

# Characters people actually type, plus everything else Unicode has.
text = st.text(alphabet=st.characters(), max_size=300)


@given(text)
def test_search_words_are_bounded_distinct_and_normalised(query: str) -> None:
    words = search_words(query)
    assert len(words) <= SEARCH_MAX_WORDS
    assert len(words) == len(set(words))
    for word in words:
        assert word and not any(c.isspace() for c in word)
        assert word == word.lower() and "ё" not in word


@given(text)
def test_like_pattern_leaves_no_unescaped_wildcard(word: str) -> None:
    pattern = like_pattern(word)
    assert pattern.startswith("%") and pattern.endswith("%")
    # Inside the outer %...%, every % and _ is preceded by an escaping backslash.
    inner = pattern[1:-1]
    unescaped = re.sub(r"\\.", "", inner)
    assert "%" not in unescaped and "_" not in unescaped
    # Undoing the escapes gives the word back: nothing is lost or added.
    assert re.sub(r"\\(.)", r"\1", inner) == word


@given(text)
def test_parse_years_never_fails_and_stays_sane(duration: str) -> None:
    years = parse_years(duration)
    assert years is None or (isinstance(years, float) and years >= 0)


@given(st.integers(min_value=0, max_value=20), st.integers(min_value=0, max_value=11))
def test_parse_years_reads_years_and_months(years: int, months: int) -> None:
    assert parse_years(f"{years} лет {months} месяцев") == round(years + months / 12, 1)


@given(text)
def test_normalize_name_is_idempotent(name: str) -> None:
    once = normalize_name(name)
    assert normalize_name(once) == once
    assert "ё" not in once
