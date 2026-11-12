import logging

from fastapi import FastAPI

from app.admissions.api import router as admissions_router
from app.catalog.api import router as catalog_router
from app.config import get_settings
from app.errors import install_error_handlers
from app.geography.api import router as geography_router
from app.meta import router as meta_router


def create_app() -> FastAPI:
    # Loading settings here makes a missing variable fail at start-up.
    get_settings()
    # The HTTP access log writes every request URL and client address, and coordinates of the
    # user travel in the query of /api/cities/nearest. Nothing personal may be logged, so the
    # access log stays off however the server is started (the Dockerfile also passes
    # --no-access-log).
    logging.getLogger("uvicorn.access").disabled = True
    app = FastAPI(title="Поступай рядом", docs_url="/api/docs", openapi_url="/api/openapi.json")

    install_error_handlers(app)
    app.include_router(geography_router)
    app.include_router(meta_router)
    app.include_router(admissions_router)
    app.include_router(catalog_router)

    @app.get("/api/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app
