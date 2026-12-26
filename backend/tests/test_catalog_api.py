"""Catalogue responses against the published test schema."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from psycopg.errors import QueryCanceled
from sqlalchemy import create_engine, event, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.db import get_engine
from app.main import create_app
from tests.database import needs_database, use_database
from tests.seed import seed, stat

pytestmark = needs_database


@pytest.fixture
def db(monkeypatch: pytest.MonkeyPatch) -> Iterator[tuple[Session, TestClient]]:
    url = use_database(monkeypatch)
    with Session(create_engine(url)) as session:
        session.execute(text("TRUNCATE sources, institutions, subjects CASCADE"))
        session.commit()
        yield session, TestClient(create_app())
        session.rollback()
        session.execute(text("TRUNCATE sources, institutions, subjects CASCADE"))
        session.commit()


def test_institution_variants_history_and_source(db: tuple[Session, TestClient]) -> None:
    session, client = db
    source, institution, program = seed(session)
    stat(session, program, source, 2024)
    stat(session, program, source, 2025)
    stat(session, program, source, 2025, "mixed")
    stat(session, program, source, 2023, published=False)
    session.commit()
    response = client.get(f"/api/institutions/{institution}")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["institution"]["detail"] == "full"
    assert body["institution"]["point"] == {"lat": 54.5, "lon": 36.3}
    assert {p["form"] for p in body["programs"]} == {"full", "part"}
    full = next(p for p in body["programs"] if p["form"] == "full")
    assert [row["year"] for row in full["history"]] == [2024, 2025]
    assert full["source"]["name"] == "Источник"
    assert client.get(f"/api/programs/{program}-full-grade11").status_code == 200


def test_total_places_without_budget_or_paid(db: tuple[Session, TestClient]) -> None:
    session, client = db
    source, institution, program = seed(session)
    session.execute(
        text(
            "INSERT INTO admission_stats (program_id, year, study_form, entry_base, score_kind, "
            "total_places, source_id, retrieved_at, published) "
            "VALUES (:p, 2025, 'full_time', 'grade11', 'exam_sum', 40, :s, now(), true)"
        ),
        {"p": program, "s": source},
    )
    session.commit()
    detail = client.get(f"/api/programs/{program}-full-grade11")
    assert detail.status_code == 200, detail.text
    assert {
        key: detail.json()["program"]["history"][0][key]
        for key in ("places", "paidPlaces", "totalPlaces")
    } == {
        "places": None,
        "paidPlaces": None,
        "totalPlaces": 40,
    }
    listing = client.get("/api/institutions")
    assert listing.json()["items"][0]["budgetPlaces"] == 0


def test_catalogue_pages_use_bounded_statements(db: tuple[Session, TestClient]) -> None:
    session, client = db
    source, parent, _ = seed(session)
    session.execute(
        text("""
            WITH branches AS (
                INSERT INTO institutions (
                    registry_key, name, type, parent_id, source_id, retrieved_at, published
                )
                SELECT 'branch-' || n, 'Branch ' || n, 'branch', :parent, :source, now(), true
                FROM generate_series(1, 32) AS n
                RETURNING id
            ), programmes AS (
                INSERT INTO programs (
                    institution_id, code, level, name, source_id, retrieved_at, published
                )
                SELECT id, '09.03.01', 'bachelor', 'Информатика', :source, now(), true
                FROM branches
                RETURNING id, institution_id
            ), pages AS (
                INSERT INTO source_pages (institution_id, url)
                SELECT id, 'https://example.org/' || id FROM branches
                RETURNING id, institution_id
            )
            INSERT INTO admission_stats (
                program_id, year, score_kind, budget_places, source_page_id,
                source_id, retrieved_at, published
            )
            SELECT programmes.id, 2025, 'exam_sum', 20, pages.id, :source, now(), true
            FROM programmes JOIN pages USING (institution_id)
        """),
        {"parent": parent, "source": source},
    )
    session.commit()
    engine = get_engine()
    statements = 0

    def count_statement(*_: object) -> None:
        nonlocal statements
        statements += 1

    event.listen(engine, "before_cursor_execute", count_statement)
    try:
        for path in ("/api/institutions", "/api/programs"):
            statements = 0
            response = client.get(path, params={"limit": 32})
            assert response.status_code == 200, response.text
            assert len(response.json()["items"]) == 32
            assert statements <= 25, (path, statements)
    finally:
        event.remove(engine, "before_cursor_execute", count_statement)


def test_branch_without_a_site_offers_the_heads(db: tuple[Session, TestClient]) -> None:
    session, client = db
    source, head, _ = seed(session)
    session.execute(
        text("UPDATE institutions SET website = 'https://head.example/' WHERE id = :i"), {"i": head}
    )
    branch = session.execute(
        text(
            "INSERT INTO institutions (registry_key, parent_id, name, short_name, type, "
            "region_code, website, source_id, retrieved_at, published) VALUES ('b1', :h, "
            "'Филиал', 'Ф', 'branch', 'RU-KLU', '', :s, now(), true) RETURNING id"
        ),
        {"h": head, "s": source},
    ).scalar_one()
    session.commit()
    body = client.get(f"/api/institutions/{branch}").json()["institution"]
    assert (body["website"], body["parentWebsite"]) == ("", "https://head.example/")


def test_lists_and_city_routes(db: tuple[Session, TestClient]) -> None:
    session, client = db
    source, institution, program = seed(session)
    stat(session, program, source, 2025)
    session.commit()
    city = session.execute(
        text("SELECT city_id FROM institutions WHERE id=:i"), {"i": institution}
    ).scalar_one()
    institutions = client.get(
        "/api/institutions", params={"cityId": city, "scope": "own", "budget": "true"}
    )
    assert institutions.status_code == 200, institutions.text
    assert institutions.json()["items"][0]["tier"] == 0
    assert institutions.json()["items"][0]["budgetPlaces"] == 20
    programs = client.get(
        "/api/programs", params={"cityId": city, "scope": "city", "level": "university"}
    )
    assert programs.status_code == 200, programs.text
    assert programs.json()["total"] == 1
    assert client.get(f"/api/cities/{city}").json()["regionCode"] == "RU-KLU"
    assert client.get(f"/api/cities/{city}/stats").json()["inCity"] == 1
    assert client.get("/api/cities/nearest", params={"lat": 54.5, "lon": 36.3}).status_code == 200


def test_institution_offsets_cover_the_catalogue(db: tuple[Session, TestClient]) -> None:
    _, client = db
    for offset in (6150, 10000):
        response = client.get("/api/institutions", params={"offset": offset})
        assert response.status_code == 200, response.text


def test_slow_statement_is_cancelled(monkeypatch: pytest.MonkeyPatch) -> None:
    use_database(monkeypatch)
    monkeypatch.setenv("STATEMENT_TIMEOUT_MS", "50")
    with get_engine().connect() as connection, pytest.raises(OperationalError) as error:
        connection.execute(text("SELECT pg_sleep(:seconds)"), {"seconds": 1})
    assert isinstance(error.value.orig, QueryCanceled)


def test_hidden_and_missing(db: tuple[Session, TestClient]) -> None:
    session, client = db
    source, institution, program = seed(session)
    session.execute(text("UPDATE programs SET published=false WHERE id=:p"), {"p": program})
    session.commit()
    assert client.get("/api/programs").json()["total"] == 0
    assert client.get(f"/api/programs/{program}-full-grade11").json()["code"] == "program_not_found"
    assert client.get("/api/institutions/999999").json() == {
        "code": "institution_not_found",
        "message": "Учебное заведение не найдено",
    }
    assert client.get("/api/cities/999999").json()["code"] == "city_not_found"


def test_subject_groups_and_candidate_filters(db: tuple[Session, TestClient]) -> None:
    session, client = db
    source, _, program = seed(session)
    stat(session, program, source, 2025)
    for name in ("Русский язык", "Английский язык", "Немецкий язык", "Творческое испытание"):
        session.execute(
            text("INSERT INTO subjects (code, name) VALUES (:code, :name)"),
            {"code": name, "name": name},
        )
    for position, names in (
        (1, ("Русский язык",)),
        (2, ("Английский язык", "Немецкий язык")),
        (3, ("Творческое испытание",)),
    ):
        group = session.execute(
            text(
                "INSERT INTO exam_groups (program_id, position, source_id, retrieved_at, "
                "published) VALUES (:p, :position, :s, now(), true) RETURNING id"
            ),
            {"p": program, "position": position, "s": source},
        ).scalar_one()
        for name in names:
            session.execute(
                text(
                    "INSERT INTO exam_group_subjects (group_id, subject_id, min_score) "
                    "SELECT :g, id, 40 FROM subjects WHERE name=:name"
                ),
                {"g": group, "name": name},
            )
    session.commit()
    detail = client.get(f"/api/programs/{program}-full-grade11").json()["program"]
    assert detail["groups"][1]["subjects"] == ["eng"]
    assert detail["groups"][2]["subjects"] == ["creative"]
    matching = client.get("/api/programs", params=[("subject", "rus"), ("subject", "eng")])
    assert matching.status_code == 200, matching.text
    assert matching.json()["total"] == 1
    assert client.get("/api/programs", params={"subject": "rus"}).json()["total"] == 0
    assert client.get("/api/programs", params={"level": "college"}).json()["total"] == 0


def test_search_scope_type_and_tier_order(db: tuple[Session, TestClient]) -> None:
    session, client = db
    source, _, _ = seed(session)
    tula = session.execute(text("SELECT id FROM cities WHERE name='Тула' LIMIT 1")).scalar_one()
    session.execute(
        text(
            "INSERT INTO institutions (registry_key, name, type, region_code, city_id, "
            "source_id, retrieved_at, published) VALUES ('i2', 'Тульский колледж', "
            "'college', 'RU-TUL', :city, :source, now(), true)"
        ),
        {"city": tula, "source": source},
    )
    session.commit()
    kaluga = session.execute(text("SELECT id FROM cities WHERE name='Калуга' LIMIT 1")).scalar_one()
    own = client.get("/api/institutions", params={"cityId": kaluga, "scope": "own"}).json()
    assert own["total"] == 1
    near = client.get("/api/institutions", params={"cityId": kaluga, "scope": "near"}).json()
    assert [item["tier"] for item in near["items"]] == [0, 1]
    assert client.get("/api/institutions", params={"type": "college"}).json()["total"] == 1
    assert client.get("/api/institutions", params={"q": "Калужскй"}).json()["total"] == 1


def test_search_query_is_bounded_and_wildcards_are_literal(db: tuple[Session, TestClient]) -> None:
    session, client = db
    seed(session)
    session.commit()
    too_long = client.get("/api/institutions", params={"q": "а" * 101})
    assert too_long.status_code == 422
    # Only the first five distinct words reach SQL: the sixth, matching nothing, is dropped.
    capped = "калуж универ калуж кал ский тет нетакогослова"
    assert client.get("/api/institutions", params={"q": capped}).json()["total"] == 1
    assert client.get("/api/institutions", params={"q": "%"}).json()["total"] == 0
    assert client.get("/api/institutions", params={"q": "_"}).json()["total"] == 0


def test_values_the_database_cannot_take_are_a_bad_request(db: tuple[Session, TestClient]) -> None:
    """Found by API fuzzing: these were 500 answers."""
    _, client = db
    nul = client.get("/api/institutions", params={"q": "ка\x00луга"})
    huge = client.get("/api/programs/99999999999999999999/history")
    beyond_int4 = client.get("/api/cities/99999999999")
    for response in (nul, beyond_int4):
        assert response.status_code == 400
        assert response.json()["code"] == "invalid_parameter"
    assert huge.status_code in (400, 422)  # beyond int64 FastAPI itself refuses it


def test_error_answers_are_in_the_openapi_document(db: tuple[Session, TestClient]) -> None:
    _, client = db
    paths = client.get("/api/openapi.json").json()["paths"]
    answers = paths["/api/programs/{program_id}/history"]["get"]["responses"]
    assert {"400", "404", "503"} <= set(answers)
