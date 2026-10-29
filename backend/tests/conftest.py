import pytest

from app.config import get_settings
from app.db import get_engine


@pytest.fixture(autouse=True)
def _clear_caches() -> None:
    get_settings.cache_clear()
    get_engine.cache_clear()
