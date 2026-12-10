# Frontend — React (Vite)

UI for the first-year persistence predictor. Talks to the Flask API in `/backend`
using the contract in `backend/README.md`. Owner: Kelvin.

## Run

Needs Node.js 20.19+ (or 22.12+). Start the backend first (`cd backend && python app.py`, port 5000), then:

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

In dev, Vite forwards `/api/*` to `http://127.0.0.1:5000` (see `vite.config.js`), so there are no CORS issues.
To call the API directly instead, copy `.env.example` to `.env` and set `VITE_API_URL=http://127.0.0.1:5000`.

`npm run build` creates a static production build in `dist/`.

## Pages

| Route | What it does |
|---|---|
| `/` | Student form (14 fields, grouped in 3 sections) → `POST /predict`. Client-side validation mirrors `backend/services/validation.py`. "Strong student" / "At-risk student" buttons fill a demo example. |
| `/result` | Prediction label, probability bar with the 50% threshold, confidence, advice, and a summary of what was sent. |
| `/admin` | `GET /predictions`: totals, at-risk %, filter, row details, delete (`DELETE /predictions/<id>`), export to CSV. |
| `/model` | Architecture, test metrics, confusion matrix and tuning results (from `model/artifacts/metrics.json`). |

The badge in the navbar polls `GET /model/status`: **Model online** (real Keras model), **Mock model**, or **Server offline**.

## Structure

```
src/
  api/predictionApi.js     all HTTP calls to the Flask API (only place that uses fetch)
  constants/fields.js      field specs + dropdown codes from "Description of Variables.docx"
  constants/modelInfo.js   model metrics shown on /model
  utils/studentForm.js     form validation + builds the POST /predict body
  components/              Navbar, ServerStatus, FormField, ProbabilityMeter, StatCard, Alert, ScrollToTop
  pages/                   PredictPage, ResultPage, AdminPage, ModelPage
  App.jsx                  routes (React Router)
  index.css                styles
```

Notes for the form:
- `second_term_gpa`, `high_school_average` and `math_score` have a "not available" checkbox that sends `null`.
- A blank second term GPA makes the model predict **At risk** almost every time (see `model/README.md`), so the field warns about it.
- School defaults to Engineering, the only school in the training data.
