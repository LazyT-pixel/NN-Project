"""
Prediction for ONE student - this is what the backend calls.

    from predict import PersistencePredictor
    predictor = PersistencePredictor()          # load once when the server starts
    predictor.predict({"first_term_gpa": 3.2, "second_term_gpa": None, ...})
    -> {"prediction": 1, "label": "Likely to persist", "probability": 0.83}

Input uses the API contract field names. Any field may be null/missing: it is filled the
same way as in training. NOTE: a null second_term_gpa strongly pushes towards "At risk",
because in the data a missing second-term GPA almost always meant the student left.
"""
import json
import os

import pandas as pd
from tensorflow import keras

import persistence_model as pm

HERE = os.path.dirname(os.path.abspath(__file__))
ARTIFACTS = os.path.join(HERE, "artifacts")

INPUT_FIELDS = [c for c in pm.COLUMNS if c != pm.TARGET]


class PersistencePredictor:
    def __init__(self, artifacts_dir=ARTIFACTS):
        self.model = keras.models.load_model(os.path.join(artifacts_dir, "persistence_model.keras"))
        with open(os.path.join(artifacts_dir, "preprocessing.json")) as f:
            self.prep = json.load(f)
        self.threshold = self.prep.get("threshold", 0.5)

    def predict(self, student: dict) -> dict:
        row = {field: student.get(field) for field in INPUT_FIELDS}
        df = pd.DataFrame([row]).astype("float64")    # None -> NaN
        X = pm.transform(df, self.prep)
        probability = float(self.model.predict(X, verbose=0)[0][0])
        prediction = int(probability >= self.threshold)
        return {
            "prediction": prediction,
            "label": "Likely to persist" if prediction == 1 else "At risk",
            "probability": round(probability, 4),     # probability the student persists
        }


if __name__ == "__main__":
    # Quick manual check: python predict.py
    predictor = PersistencePredictor()
    examples = {
        "strong student": {"first_term_gpa": 3.6, "second_term_gpa": 3.4, "first_language": 1,
                           "funding": 2, "school": 6, "fast_track": 2, "coop": 1, "residency": 1,
                           "gender": 2, "prev_education": 1, "age_group": 2,
                           "high_school_average": 85.0, "math_score": 38.0, "english_grade": 9},
        "struggling student": {"first_term_gpa": 0.8, "second_term_gpa": 1.0, "first_language": 3,
                               "funding": 4, "school": 6, "fast_track": 2, "coop": 2, "residency": 2,
                               "gender": 2, "prev_education": 1, "age_group": 3,
                               "high_school_average": None, "math_score": None, "english_grade": 7},
        "mostly empty form": {"first_term_gpa": 2.9},
    }
    for name, student in examples.items():
        print(f"{name:<20} -> {predictor.predict(student)}")
