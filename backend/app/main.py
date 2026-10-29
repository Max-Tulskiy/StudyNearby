from fastapi import FastAPI

from app.config import get_settings


def create_app() -> FastAPI:
    # Loading settings here makes a missing variable fail at start-up.
    get_settings()
    app = FastAPI(title="Поступай рядом", docs_url="/api/docs", openapi_url="/api/openapi.json")

    @app.get("/api/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app
