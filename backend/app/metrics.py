"""Prometheus metrics of the API, for the monitoring on the server.

/metrics is outside /api, so Caddy never proxies it: only containers on the stack's network reach
it. Requests are counted by route template (/api/cities/nearest, /api/institutions/{id}), never by
URL, so no query string, coordinates included, ends up in a label; paths no route matches share
one label, so a scanner's thousand made-up paths add nothing.
"""

import time
from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response
from prometheus_client import CONTENT_TYPE_LATEST, Gauge, Histogram, generate_latest
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db import get_engine
from app.meta import latest_updates

# Module level: the default registry accepts each name once, and tests build many apps.
REQUESTS = Histogram(
    "postupay_http_request_duration_seconds",
    "API requests by method, route template and status, with their duration.",
    ["method", "route", "status"],
    buckets=(0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10),
)
DATA_UPDATED = Gauge(
    "postupay_data_updated_timestamp_seconds",
    "When each type of data was last refreshed successfully (as /api/meta reports it).",
    ["kind"],
)

# Not counted: the scrape itself and the health checks of Docker and the monitoring.
UNCOUNTED = {"/metrics", "/api/health"}


def install_metrics(app: FastAPI) -> None:
    @app.middleware("http")
    async def count(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        start = time.perf_counter()
        status = 500  # stays when the handler raises
        try:
            response = await call_next(request)
            status = response.status_code
            return response
        finally:
            route = request.scope.get("route")
            template = getattr(route, "path", None) or "unmatched"
            if template not in UNCOUNTED:
                REQUESTS.labels(request.method, template, str(status)).observe(
                    time.perf_counter() - start
                )

    @app.get("/metrics", include_in_schema=False)
    def metrics() -> Response:
        try:
            with Session(get_engine()) as session:
                for kind, finished in latest_updates(session).items():
                    DATA_UPDATED.labels(kind).set(finished.timestamp())
        except SQLAlchemyError:
            pass  # the request metrics still matter when the database does not answer
        return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
