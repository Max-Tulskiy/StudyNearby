import logging

from fastapi import FastAPI

from app.admissions.api import router as admissions_router
from app.catalog.api import router as catalog_router
from app.config import get_settings
from app.errors import install_error_handlers
from app.geography.api import router as geography_router
from app.meta import router as meta_router
from app.metrics import install_metrics


def create_app() -> FastAPI:
    # Loading settings here makes a missing variable fail at start-up.
    get_settings()
    # The access log is Caddy's (deploy/Caddyfile): it sees the real client address and drops the
    # coordinates of /api/cities/nearest. Uvicorn's own would write every URL with the coordinates
    # and the proxy's address, so it stays off however the server is started (the Dockerfile also
    # passes --no-access-log).
    logging.getLogger("uvicorn.access").disabled = True
    app = FastAPI(title="Поступай рядом", docs_url="/api/docs", openapi_url="/api/openapi.json")

    install_error_handlers(app)
    install_metrics(app)
    app.include_router(geography_router)
    app.include_router(meta_router)
    app.include_router(admissions_router)
    app.include_router(catalog_router)

    @app.get("/api/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app
