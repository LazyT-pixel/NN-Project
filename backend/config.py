import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DB_PATH = os.environ.get("DB_PATH", os.path.join(BASE_DIR, "predictions.db"))

# Aidan's model code + artifacts live in the repo's /model folder.
# predict.PersistencePredictor loads artifacts/persistence_model.keras and
# artifacts/preprocessing.json. Override with the MODEL_DIR env var if needed.
MODEL_DIR = os.environ.get("MODEL_DIR", os.path.join(BASE_DIR, "..", "model"))

# Feature order expected by the model — column order in "Student data.csv"
# (everything except the FirstYearPersistence target).
FEATURE_ORDER = [
    "first_term_gpa",
    "second_term_gpa",
    "first_language",
    "funding",
    "school",
    "fast_track",
    "coop",
    "residency",
    "gender",
    "prev_education",
    "age_group",
    "high_school_average",
    "math_score",
    "english_grade",
]

LABELS = {0: "At risk", 1: "Likely to persist"}
