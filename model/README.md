# /model: First-Year Persistence neural network

Predicts whether a student will **persist through first year** (1) or is **at risk** of leaving (0)
from the 14 inputs in the API contract. Owner: Aidan.

## Files
| File | What it does |
|---|---|
| `persistence_model.py` | Shared code: column names, cleaning, preprocessing, model architecture |
| `train.py` | Cleans the data, tunes hyperparameters, trains, evaluates, saves `artifacts/` |
| `predict.py` | `PersistencePredictor`: loads the artifacts and predicts for one student (**backend uses this**) |
| `artifacts/persistence_model.keras` | The trained network |
| `artifacts/preprocessing.json` | Medians, one-hot vocabularies, means/stds learned from the training data |
| `artifacts/metrics.json` | Test results, tuning results, confusion matrix |
| `data/` | Put `Student data.csv` here to retrain (not committed) |

## Setup
Use **Python 3.10–3.12** (TensorFlow does not support 3.14 yet).
```bash
cd model
python -m venv venv
venv\Scripts\activate          # Windows  (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
python predict.py              # quick check, prints 3 example predictions
```

## For the backend
Load the predictor **once** when Flask starts, then call it for every request:
```python
import sys; sys.path.append("../model")
from predict import PersistencePredictor

predictor = PersistencePredictor()

@app.route("/predict", methods=["POST"])
def predict():
    result = predictor.predict(request.get_json())
    # result == {"prediction": 1, "label": "Likely to persist", "probability": 0.85}
    ...save to SQLite, return jsonify(result)
```
- Input keys are the API contract names (`first_term_gpa`, `second_term_gpa`, ...). Any field can be `null`/missing; it is filled the same way as in training.
- `probability` = probability the student **persists** (0–1). `school` is accepted but ignored (every student in the data has the same school).

## For the frontend
**`second_term_gpa` matters a lot.** In the data, 159 of the 160 students with no second-term GPA left
the college, so a blank second-term GPA makes the model predict **At risk** almost every time.
Label the field so users know: *"Leave blank only if the student did not complete a second term."*

## Results (test set: 216 students never used for training or tuning)
- Accuracy **86.1%** (always guessing "persists" would score 79.2%)
- AUC **0.91**
- At-risk students: **36 of 45 caught** (recall 0.80, precision 0.63)
- Confusion matrix (rows actual, cols predicted): `[[36, 9], [21, 150]]`

## How it works
1. **Cleaning:** skip the 24-line header, `?` -> missing, clip values outside valid ranges (13 high school averages > 100), drop `school` (constant).
2. **Missing values:** median (numeric) / most common value (categorical), plus 0/1 "was missing" flags for second-term GPA, high school average and math score, because *being missing* is informative.
3. **Features:** `gpa_change` = second - first term GPA; numeric features standardized; categorical codes one-hot encoded (codes like funding = 4 are labels, not amounts).
4. **Split:** stratified 70% train / 15% validation / 15% test. Preprocessing statistics come from the training set only.
5. **Imbalance:** only ~21% of students leave, so class weights make each at-risk student count ~2.4x in the loss.
6. **Network:** Dense(64, ReLU) -> Dropout(0.2) -> Dense(32, ReLU) -> Dense(1, sigmoid); Adam, binary cross-entropy, early stopping on validation loss.
7. **Tuning:** 12 combinations of hidden units (16/32/64), dropout (0.2/0.4) and learning rate (0.001/0.003), chosen by F1 on the at-risk class (validation set).
8. **Comparison:** without second-term GPA (predicting right after first term) the model drops to 74.1% accuracy, AUC 0.78. Most of the predictive power comes from second-term results.

## Retrain
```bash
python train.py --data "data/Student data.csv"    # ~3-6 min on CPU
```
