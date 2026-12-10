# PersistAI: First-Year Persistence Predictor

COMP 258 Neural Networks group project. A full-stack app that predicts whether a
college student will **persist through first year** or is **at risk** of leaving,
so advisors can reach out early.

A user enters a student's grades, program and background in a React form. The Flask
REST API validates it, runs it through a Keras neural network, stores the result in
SQLite and returns the prediction. An admin page lists every saved prediction.

```
React (Vite)  ──POST /predict──▶  Flask REST API  ──▶  Keras model (/model)
  frontend/                        backend/        ──▶  SQLite (predictions.db)
```

## Team

| Part | Folder | Built by |
|---|---|---|
| Neural network: data cleaning, training, tuning, `predict.py` | [`model/`](model/README.md) | Aidan Williams |
| REST API (MVC) + SQLite storage | [`backend/`](backend/README.md) | Mohammed |
| React frontend: predict, result, admin and model pages | [`frontend/`](frontend/README.md) | Kelvin Chen |

## Requirements

- **Python 3.10–3.12** (TensorFlow does not support Python 3.14 yet; 3.12 is tested)
- **Node.js 20.19+**

## Run it

Use two terminals, from the project folder.

**1. Backend** (port 5000)
```bash
py -3.12 -m venv .venv                 # Mac/Linux: python3.12 -m venv .venv
source .venv/Scripts/activate          # Mac/Linux: source .venv/bin/activate
                                       # PowerShell: .venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
cd backend
python test_api.py                     # optional: 7 tests, OK
python app.py
```
The server only starts if the trained model loads. `http://127.0.0.1:5000/model/status`
should show `"mode": "keras"`.

**2. Frontend** (port 5173)
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. The navbar badge should say **Model online**.
"Strong student" and "At-risk student" fill in a demo example.

## Results

On 216 test students never used for training or tuning: **86.1% accuracy**
(always guessing "persists" would score 79.2%), **AUC 0.91**, and **36 of 45**
at-risk students identified. Details: [`model/README.md`](model/README.md) and
the app's *About the model* page.

## Data

`Student data.csv` (HYPE first-year persistence data) is not included in the repository.
To retrain, place it at `model/data/Student data.csv` and run `python model/train.py`.
The trained model in `model/artifacts/` is included, so retraining is not needed to run the app.
