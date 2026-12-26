from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration read from the environment.

    DATABASE_URL has no default on purpose: the API must refuse to start
    without an explicit database instead of silently using a wrong one.
    """

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    # The heaviest search takes about 4 s on the full catalogue on a developer machine.
    statement_timeout_ms: int = Field(default=15000, gt=0)
    environment: str = "development"


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
