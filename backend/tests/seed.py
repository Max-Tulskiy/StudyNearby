"""A small published data set: the catalogue tests use it, and `python -m tests.seed` loads it
into the database the security scans (DAST, API fuzzing) run against.

The default mode expects the schema and geography to be loaded. With `--initialize`,
the dev stack loads both SQL fixtures and the sample in one transaction.
"""

import argparse
import os
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session


def seed(session: Session) -> tuple[int, int, int]:
    source = session.execute(
        text(
            "INSERT INTO sources (code, name, url, kind) "
            "VALUES ('s', 'Источник', 'https://example.org', 'website') RETURNING id"
        )
    ).scalar_one()
    city = session.execute(text("SELECT id FROM cities WHERE name = 'Калуга' LIMIT 1")).scalar_one()
    institution = session.execute(
        text(
            "INSERT INTO institutions (registry_key, name, short_name, type, region_code, "
            "city_id, source_id, retrieved_at, published, lat, lon) "
            "VALUES ('i1', 'Калужский университет', 'КалГУ', 'university', 'RU-KLU', "
            ":city, :source, now(), true, 54.5, 36.3) RETURNING id"
        ),
        {"city": city, "source": source},
    ).scalar_one()
    program = session.execute(
        text(
            "INSERT INTO programs (institution_id, code, level, name, duration, source_id, "
            "retrieved_at, published) VALUES (:i, '09.03.01', 'bachelor', 'Информатика', "
            "'4 года', :s, now(), true) RETURNING id"
        ),
        {"i": institution, "s": source},
    ).scalar_one()
    return int(source), int(institution), int(program)


def stat(
    session: Session,
    program: int,
    source: int,
    year: int,
    form: str = "full_time",
    published: bool = True,
) -> None:
    session.execute(
        text(
            "INSERT INTO admission_stats (program_id, year, study_form, entry_base, score_kind, "
            "budget_places, passing_score, source_id, retrieved_at, published) "
            "VALUES (:p, :y, :f, 'grade11', 'exam_sum', 20, 230, :s, now(), :pub)"
        ),
        {"p": program, "y": year, "f": form, "s": source, "pub": published},
    )


def initialize_database(session: Session) -> None:
    # Serialize concurrent seed-db runs. Extension-owned relations such as
    # PostGIS's spatial_ref_sys do not count as an existing application schema.
    session.execute(text("SELECT pg_advisory_xact_lock(hashtext('postupay.seed-db'))"))
    has_schema = session.execute(
        text("""
            SELECT EXISTS (
                SELECT 1 FROM pg_class AS relation
                JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
                WHERE namespace.nspname = 'public'
                  AND relation.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
                  AND NOT EXISTS (
                      SELECT 1 FROM pg_depend AS dependency
                      WHERE dependency.classid = 'pg_class'::regclass
                        AND dependency.objid = relation.oid
                        AND dependency.deptype = 'e'
                  )
            )
        """)
    ).scalar_one()
    if has_schema:
        raise SystemExit(
            "seed-db: the database already contains a schema. Use an empty dev database."
        )

    connection = session.connection()
    for name in ("schema.sql", "geography.sql"):
        sql = Path(__file__).with_name(name).read_text(encoding="utf-8")
        connection.exec_driver_sql(sql, execution_options={"no_parameters": True})
    # The dumps clear search_path, but the sample uses unqualified table names.
    connection.exec_driver_sql("SET LOCAL search_path TO public")


def main() -> None:
    """Seeds the database named by DATABASE_URL: one institution, a programme, two years."""
    parser = argparse.ArgumentParser(description=main.__doc__)
    parser.add_argument(
        "--initialize", action="store_true", help="load fixtures into an empty database"
    )
    args = parser.parse_args()

    try:
        with Session(create_engine(os.environ["DATABASE_URL"])) as session, session.begin():
            if args.initialize:
                initialize_database(session)
            source, _, program = seed(session)
            for year in (2024, 2025):
                stat(session, program, source, year)
    except (KeyError, OSError, SQLAlchemyError):
        if not args.initialize:
            raise
        raise SystemExit(
            "seed-db: could not load the sample. Check the dev database and fixtures."
        ) from None


if __name__ == "__main__":
    main()
