"""Smoke test for the API — run `python app.py` first, then `python test_api.py`."""

import json
import urllib.request
import urllib.error

BASE = "http://localhost:5000"


def call(method, path, body=None):
    req = urllib.request.Request(
        BASE + path,
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read() or "null")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or "null")


VALID = {
    "first_term_gpa": 3.2, "second_term_gpa": 3.0, "first_language": 1,
    "funding": 2, "school": 6, "fast_track": 2, "coop": 1, "residency": 1,
    "gender": 2, "prev_education": 1, "age_group": 3,
    "high_school_average": 85.0, "math_score": 35.0, "english_grade": 9,
}

print("health:", call("GET", "/health"))
print("model status:", call("GET", "/model/status"))

status, res = call("POST", "/predict", VALID)
print("predict (valid):", status, res)
assert status == 200 and res["label"] in ("Likely to persist", "At risk")

low = dict(VALID, first_term_gpa=0.5, second_term_gpa=None,
           high_school_average=None, math_score=None)
print("predict (low gpa + nulls):", call("POST", "/predict", low))

bad = dict(VALID, gender=9, math_score="abc")
status, res = call("POST", "/predict", bad)
print("predict (invalid):", status, res)
assert status == 400

status, rows = call("GET", "/predictions")
print("predictions:", status, f"{len(rows)} rows, newest id={rows[0]['id']}")
assert status == 200 and len(rows) >= 2

status, _ = call("DELETE", f"/predictions/{rows[0]['id']}")
print("delete newest:", status)
assert status == 204

print("ALL TESTS PASSED")
