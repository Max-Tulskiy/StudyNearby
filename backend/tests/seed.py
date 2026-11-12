"""A small published data set: the catalogue tests use it, and `python -m tests.seed` loads it
into the database the security scans (DAST, API fuzzing) run against.

The database must already hold the schema and geography from Harvester (`schema.sql`,
`geography.sql` in this folder).
"""

import os

from sqlalchemy import create_engine, text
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


def main() -> None:
    """Seeds the database named by DATABASE_URL: one institution, a programme, two years."""
    with Session(create_engine(os.environ["DATABASE_URL"])) as session:
        source, _, program = seed(session)
        for year in (2024, 2025):
            stat(session, program, source, year)
        session.commit()


if __name__ == "__main__":
    main()
