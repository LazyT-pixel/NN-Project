import sqlite3
from contextlib import contextmanager

import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS predictions (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    first_term_gpa      REAL    NOT NULL,
    second_term_gpa     REAL,
    first_language      INTEGER NOT NULL,
    funding             INTEGER NOT NULL,
    school              INTEGER NOT NULL,
    fast_track          INTEGER NOT NULL,
    coop                INTEGER NOT NULL,
    residency           INTEGER NOT NULL,
    gender              INTEGER NOT NULL,
    prev_education      INTEGER NOT NULL,
    age_group           INTEGER NOT NULL,
    high_school_average REAL,
    math_score          REAL,
    english_grade       INTEGER NOT NULL,
    prediction          INTEGER NOT NULL,
    label               TEXT    NOT NULL,
    probability         REAL    NOT NULL,
    created_at          TEXT    NOT NULL DEFAULT (datetime('now'))
);
"""


@contextmanager
def get_connection():
    """Open a connection, commit on success (roll back on error), and always close it."""
    conn = sqlite3.connect(config.DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            yield conn
    finally:
        conn.close()


def init_db():
    with get_connection() as conn:
        conn.executescript(SCHEMA)
