import config
from models.db import get_connection

_COLUMNS = config.FEATURE_ORDER


def insert_prediction(features, prediction, label, probability):
    sql = (
        f"INSERT INTO predictions ({', '.join(_COLUMNS)}, prediction, label, probability) "
        f"VALUES ({', '.join('?' for _ in _COLUMNS)}, ?, ?, ?)"
    )
    values = [features[c] for c in _COLUMNS] + [prediction, label, probability]
    with get_connection() as conn:
        cur = conn.execute(sql, values)
        return cur.lastrowid


def list_predictions():
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM predictions ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]


def delete_prediction(prediction_id):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM predictions WHERE id = ?", (prediction_id,))
        return cur.rowcount
