# Backend — Flask REST API + SQLite

Serves first-year-persistence predictions from the neural network in `/model`
and stores every prediction in a local SQLite database for the admin page.

## Setup

Use **Python 3.10–3.12** (TensorFlow has no build for 3.14 yet).

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
python app.py
```

The API runs on `http://localhost:5000`. If the trained model can't be loaded
(TensorFlow missing or too old, or `model/artifacts` missing), the server
**refuses to start** and prints why, so a demo never runs on fake predictions.

For frontend work without TensorFlow only: `ALLOW_MOCK=1 python app.py`
(PowerShell: `$env:ALLOW_MOCK="1"; python app.py`) uses a fake formula and prints a warning.
Debugger: `FLASK_DEBUG=1 python app.py` (localhost only).

Tests: `python test_api.py` (no running server needed; uses a temporary database).

## Endpoints

| Method | Path               | Description                                   |
|--------|--------------------|-----------------------------------------------|
| POST   | `/predict`         | Validate input, return + save a prediction    |
| GET    | `/predictions`     | All saved predictions, newest first (admin)   |
| DELETE | `/predictions/<id>`| Remove a saved prediction (admin)             |
| GET    | `/health`          | Liveness check                                |
| GET    | `/model/status`    | Shows `keras` vs `mock` mode and load errors  |

### POST /predict

```json
{
  "first_term_gpa": 3.2, "second_term_gpa": 3.0, "first_language": 1,
  "funding": 2, "school": 6, "fast_track": 2, "coop": 1, "residency": 1,
  "gender": 2, "prev_education": 1, "age_group": 3,
  "high_school_average": 85.0, "math_score": 35.0, "english_grade": 9
}
```

`second_term_gpa`, `high_school_average` and `math_score` may be `null`.
Field ranges/choices follow *Description of Variables.docx*; invalid
requests get `400 {"error": "..."}`.

Response:

```json
{"id": 7, "prediction": 1, "label": "Likely to persist", "probability": 0.83}
```

`probability` is the model's estimated probability of first-year persistence
(class 1), so values below 0.5 come with `prediction: 0` / `"At risk"`.

## How the model is wired

The backend calls `PersistencePredictor` from `model/predict.py` (same
repo — the backend adds `../model` to `sys.path` at startup, override with
the `MODEL_DIR` env var). It loads `artifacts/persistence_model.keras` +
`artifacts/preprocessing.json` once, then handles all imputation/encoding
exactly as in training.

If the artifacts or TensorFlow aren't available, the server **refuses to
start** and prints the reason. A deterministic mock is only used when
started with `ALLOW_MOCK=1` (frontend work without TensorFlow); check
`GET /model/status` to see which mode is active (`keras` vs `mock`).

Note: in the training data a missing `second_term_gpa` almost always means
the student left, so a null there will predict **At risk** nearly every
time. That's the model's real behavior, not a bug.

## Layout (MVC-ish)

```
app.py                            entry point, Flask app factory
config.py                         paths, feature order, constants
controllers/prediction_controller.py   routes (view layer)
models/db.py                      SQLite schema + connections
models/prediction_repository.py   prediction CRUD
services/model_service.py         Keras loading + prediction (mock only with ALLOW_MOCK=1)
services/validation.py            request validation rules
```
