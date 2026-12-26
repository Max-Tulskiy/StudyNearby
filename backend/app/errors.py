from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from psycopg.errors import QueryCanceled
from pydantic import BaseModel
from sqlalchemy.exc import DataError, OperationalError


class ApiError(Exception):
    """Error body is always {code, message}; the message is Russian and shown to the user."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message


class ErrorBody(BaseModel):
    code: str
    message: str


# The error answers of the routers, so the OpenAPI document (and the API fuzzing that follows it)
# knows them. 422 stays FastAPI's own validation answer.
ERROR_RESPONSES: dict[int | str, dict[str, Any]] = {
    400: {"model": ErrorBody, "description": "A parameter the database cannot take"},
    404: {"model": ErrorBody, "description": "Not found"},
    503: {"model": ErrorBody, "description": "Database statement cancelled"},
}


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def handle_api_error(_: Request, error: ApiError) -> JSONResponse:
        return JSONResponse(
            status_code=error.status_code,
            content={"code": error.code, "message": error.message},
        )

    @app.exception_handler(DataError)
    async def handle_data_error(_: Request, __: DataError) -> JSONResponse:
        # A value valid for Python but not for PostgreSQL: a NUL byte in a text parameter, an id
        # beyond the column's integer range. It is the caller's mistake, not a server error.
        return JSONResponse(
            status_code=400,
            content={"code": "invalid_parameter", "message": "Некорректный параметр запроса"},
        )

    @app.exception_handler(OperationalError)
    async def handle_operational_error(_: Request, error: OperationalError) -> JSONResponse:
        if not isinstance(error.orig, QueryCanceled):
            raise error
        return JSONResponse(
            status_code=503,
            content={"code": "query_cancelled", "message": "Запрос к базе данных отменён"},
        )
