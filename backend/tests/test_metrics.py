"""The API's metrics count requests by route, and nothing in them locates a student."""

import pytest
from fastapi.testclient import TestClient

from app.main import create_app

LAT, LON = "55.123456", "37.654321"  # synthetic, nobody's location


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    # Port 1 refuses at once: the routes fail without a database, and are still counted.
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://u:p@127.0.0.1:1/db")
    return TestClient(create_app(), raise_server_exceptions=False)


def test_requests_are_counted_by_route_without_the_query(client: TestClient) -> None:
    client.get(f"/api/cities/nearest?lat={LAT}&lon={LON}")
    client.get("/wp-admin/setup-config.php?step=1")
    body = client.get("/metrics").text

    assert 'route="/api/cities/nearest"' in body
    assert 'route="unmatched"' in body
    assert "wp-admin" not in body
    for secret in (LAT, LON, "lat=", "lon="):
        assert secret not in body


def test_health_checks_and_scrapes_are_not_counted(client: TestClient) -> None:
    client.get("/api/health")
    client.get("/metrics")
    body = client.get("/metrics").text
    assert 'route="/api/health"' not in body
    assert 'route="/metrics"' not in body


def test_metrics_answer_without_a_database_and_stay_out_of_the_schema(client: TestClient) -> None:
    response = client.get("/metrics")
    assert response.status_code == 200
    assert "postupay_http_request_duration_seconds" in response.text
    assert "/metrics" not in client.get("/api/openapi.json").json()["paths"]
