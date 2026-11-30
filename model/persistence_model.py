"""
Shared code for the First-Year Persistence model (COMP258 Group Project).

Used by:
  train.py   - cleans the data, tunes and trains the network, saves the artifacts
  predict.py - loads the artifacts and predicts for one student (used by the backend API)

Preprocessing is done in NumPy using statistics learned from the TRAINING data only
(medians, most common values, one-hot vocabularies, means and standard deviations).
They are saved to artifacts/preprocessing.json so predictions use exactly the same steps.
"""
import numpy as np
import pandas as pd
from tensorflow import keras

# Column order in Student data.csv. Names match the API contract (POST /predict).
COLUMNS = ["first_term_gpa", "second_term_gpa", "first_language", "funding", "school",
           "fast_track", "coop", "residency", "gender", "prev_education", "age_group",
           "high_school_average", "math_score", "english_grade", "persistence"]
TARGET = "persistence"

# "school" is the same (6) for every student, so it carries no information and is not used.
NUMERIC = ["first_term_gpa", "second_term_gpa", "high_school_average", "math_score"]
CATEGORICAL = ["first_language", "funding", "fast_track", "coop", "residency",
               "gender", "prev_education", "age_group", "english_grade"]

# Valid ranges from "Description of Variables"; values outside are clipped.
VALID_RANGES = {"first_term_gpa": (0.0, 4.5), "second_term_gpa": (0.0, 4.5),
                "high_school_average": (0.0, 100.0), "math_score": (0.0, 50.0)}

# A missing value can itself be informative (e.g. no second-term GPA usually means the
# student left), so these columns get a 0/1 "was missing" flag before being filled in.
MISSING_FLAGS = ["second_term_gpa", "high_school_average", "math_score"]


def load_dataset(path):
    """Read the raw CSV: skip the 24-line description header, turn '?' into NaN."""
    df = pd.read_csv(path, skiprows=24, header=None, names=COLUMNS, na_values="?")
    return df.dropna(how="all").reset_index(drop=True)


def fit_preprocessor(train_df):
    """Learn every statistic needed for preprocessing, from the training rows only."""
    prep = {"medians": {}, "modes": {}, "vocab": {}}
    clipped = train_df.copy()
    for col, (low, high) in VALID_RANGES.items():
        clipped[col] = clipped[col].clip(low, high)
    for col in NUMERIC:
        prep["medians"][col] = float(clipped[col].median())
    for col in CATEGORICAL:
        prep["modes"][col] = float(clipped[col].mode()[0])
        prep["vocab"][col] = sorted(float(v) for v in clipped[col].dropna().unique())

    numeric_block = _numeric_features(clipped, prep)
    prep["means"] = numeric_block.mean(axis=0).tolist()
    stds = numeric_block.std(axis=0)
    prep["stds"] = np.where(stds == 0, 1.0, stds).tolist()   # avoid dividing by zero
    return prep


def _numeric_features(df, prep):
    """Missing flags, filled numeric columns and the engineered gpa_change feature."""
    flags = [df[col].isna().astype(float).values for col in MISSING_FLAGS]
    filled = {col: df[col].fillna(prep["medians"][col]).values for col in NUMERIC}
    gpa_change = filled["second_term_gpa"] - filled["first_term_gpa"]
    return np.column_stack([filled[c] for c in NUMERIC] + [gpa_change] + flags)


def transform(df, prep):
    """Raw rows -> model-ready matrix: clip, fill, flag, standardize, one-hot."""
    df = df.copy()
    for col, (low, high) in VALID_RANGES.items():
        df[col] = pd.to_numeric(df[col], errors="coerce").clip(low, high)
    for col in CATEGORICAL:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    numeric = (_numeric_features(df, prep) - np.array(prep["means"])) / np.array(prep["stds"])

    one_hots = []
    for col in CATEGORICAL:
        values = df[col].fillna(prep["modes"][col]).values
        vocab = prep["vocab"][col]
        # a code never seen in training becomes all zeros instead of crashing
        one_hots.append(np.array([[1.0 if v == code else 0.0 for code in vocab] for v in values]))
    return np.hstack([numeric] + one_hots).astype("float32")


def feature_names(prep):
    names = NUMERIC + ["gpa_change"] + [f"{c}_missing" for c in MISSING_FLAGS]
    for col in CATEGORICAL:
        names += [f"{col}={int(code)}" for code in prep["vocab"][col]]
    return names


def build_model(n_inputs, hidden_units=32, dropout=0.3, learning_rate=1e-3):
    """Small MLP for binary classification: output = probability the student persists."""
    model = keras.Sequential([
        keras.Input(shape=(n_inputs,)),
        keras.layers.Dense(hidden_units, activation="relu"),
        keras.layers.Dropout(dropout),
        keras.layers.Dense(hidden_units // 2, activation="relu"),
        keras.layers.Dense(1, activation="sigmoid"),
    ])
    model.compile(optimizer=keras.optimizers.Adam(learning_rate),
                  loss="binary_crossentropy",
                  metrics=["accuracy", keras.metrics.AUC(name="auc")])
    return model
