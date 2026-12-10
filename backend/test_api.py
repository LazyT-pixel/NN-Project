"""API tests - run `python test_api.py` (no running server needed).

Uses Flask's test client and a temporary SQLite file, so the real
predictions.db is never touched.
"""

import os
import tempfile
import unittest

# Must be set before config/app are imported
os.environ["DB_PATH"] = os.path.join(tempfile.mkdtemp(), "test_predictions.db")

from app import app  # noqa: E402

VALID = {
    "first_term_gpa": 3.2, "second_term_gpa": 3.0, "first_language": 1,
    "funding": 2, "school": 6, "fast_track": 2, "coop": 1, "residency": 1,
    "gender": 2, "prev_education": 1, "age_group": 3,
    "high_school_average": 85.0, "math_score": 35.0, "english_grade": 9,
}


class PredictionApiTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def post(self, body=None, raw=None):
        data = raw if raw is not None else None
        if raw is None:
            return self.client.post("/predict", json=body)
        return self.client.post("/predict", data=data, content_type="application/json")

    def test_uses_real_model(self):
        # Fails if the server fell back to the fake mock model
        res = self.client.get("/model/status")
        self.assertEqual(res.get_json()["mode"], "keras", res.get_json()["load_error"])

    def test_valid_prediction_is_returned_and_saved(self):
        res = self.post(VALID)
        self.assertEqual(res.status_code, 200)
        body = res.get_json()
        self.assertIn(body["label"], ("Likely to persist", "At risk"))
        self.assertTrue(0.0 <= body["probability"] <= 1.0)
        saved = self.client.get("/predictions").get_json()
        self.assertEqual(saved[0]["id"], body["id"])

    def test_nullable_fields_accept_null(self):
        low = dict(VALID, first_term_gpa=0.5, second_term_gpa=None,
                   high_school_average=None, math_score=None)
        self.assertEqual(self.post(low).status_code, 200)

    def test_invalid_values_return_400(self):
        bad_cases = [
            dict(VALID, gender=9),                         # not a valid code
            dict(VALID, math_score="abc"),                 # not a number
            dict(VALID, first_term_gpa=5.0),               # out of range
            dict(VALID, first_term_gpa="nan"),             # NaN as a string
            dict(VALID, funding="inf"),                    # infinity in an integer field
            {k: v for k, v in VALID.items() if k != "funding"},  # required field missing
        ]
        for body in bad_cases:
            with self.subTest(body=body):
                self.assertEqual(self.post(body).status_code, 400)

    def test_raw_json_nan_and_huge_numbers_return_400(self):
        import json
        raw = json.dumps(VALID)
        for bad in (raw.replace('"first_term_gpa": 3.2', '"first_term_gpa": NaN'),
                    raw.replace('"funding": 2', '"funding": 1e400')):
            with self.subTest(body=bad[:40]):
                self.assertEqual(self.post(raw=bad).status_code, 400)

    def test_non_object_body_returns_400(self):
        self.assertEqual(self.post(raw="").status_code, 400)
        self.assertEqual(self.post([1, 2]).status_code, 400)

    def test_delete_prediction(self):
        new_id = self.post(VALID).get_json()["id"]
        self.assertEqual(self.client.delete(f"/predictions/{new_id}").status_code, 204)
        self.assertEqual(self.client.delete(f"/predictions/{new_id}").status_code, 404)


if __name__ == "__main__":
    unittest.main(verbosity=2)
