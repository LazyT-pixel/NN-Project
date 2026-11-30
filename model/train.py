"""
Train the First-Year Persistence model.

    python train.py                       # uses data/Student data.csv
    python train.py --data path/to/file.csv

Steps: load + clean -> stratified 70/15/15 split -> preprocessing learned on train only
-> hyperparameter search (validation set) -> final evaluation on the untouched test set
-> save artifacts/ (model, preprocessing.json, metrics.json).
"""
import argparse
import itertools
import json
import os

import numpy as np
import tensorflow as tf
from tensorflow import keras
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix, f1_score, roc_auc_score
from sklearn.utils.class_weight import compute_class_weight

import persistence_model as pm

HERE = os.path.dirname(os.path.abspath(__file__))
ARTIFACTS = os.path.join(HERE, "artifacts")
SEED = 42

# Hyperparameters tried during tuning
GRID = {"hidden_units": [16, 32, 64], "dropout": [0.2, 0.4], "learning_rate": [1e-3, 3e-3]}


def set_seed():
    np.random.seed(SEED)
    tf.random.set_seed(SEED)
    keras.utils.set_random_seed(SEED)


def train_one(X_tr, y_tr, X_val, y_val, class_weight, **params):
    set_seed()
    model = pm.build_model(X_tr.shape[1], **params)
    early_stop = keras.callbacks.EarlyStopping(monitor="val_loss", patience=15,
                                               restore_best_weights=True)
    history = model.fit(X_tr, y_tr, validation_data=(X_val, y_val), epochs=200,
                        batch_size=32, class_weight=class_weight,
                        callbacks=[early_stop], verbose=0)
    return model, history


def evaluate(model, X, y):
    prob = model.predict(X, verbose=0).ravel()
    pred = (prob >= 0.5).astype(int)
    return {
        "accuracy": float((pred == y).mean()),
        "auc": float(roc_auc_score(y, prob)),
        "f1_at_risk": float(f1_score(y, pred, pos_label=0)),   # how well we catch students who leave
        "f1_persist": float(f1_score(y, pred, pos_label=1)),
    }, pred


def run_experiment(df, drop_columns=(), grid=GRID):
    """Split, preprocess, tune and test. drop_columns lets us compare feature sets."""
    df = df.copy()
    for col in drop_columns:
        df[col] = 0.0               # same constant for everyone -> the column carries no information
    train_df, temp_df = train_test_split(df, test_size=0.30, stratify=df[pm.TARGET],
                                         random_state=SEED)
    val_df, test_df = train_test_split(temp_df, test_size=0.50, stratify=temp_df[pm.TARGET],
                                       random_state=SEED)

    prep = pm.fit_preprocessor(train_df)
    X_tr, X_val, X_te = (pm.transform(d, prep) for d in (train_df, val_df, test_df))
    y_tr, y_val, y_te = (d[pm.TARGET].astype(int).values for d in (train_df, val_df, test_df))

    # Only ~21% of students leave: weight them more so the model doesn't ignore them
    weights = compute_class_weight("balanced", classes=np.array([0, 1]), y=y_tr)
    class_weight = {0: float(weights[0]), 1: float(weights[1])}

    results = []
    for hidden, dropout, lr in itertools.product(*grid.values()):
        params = {"hidden_units": hidden, "dropout": dropout, "learning_rate": lr}
        model, history = train_one(X_tr, y_tr, X_val, y_val, class_weight, **params)
        val_metrics, _ = evaluate(model, X_val, y_val)
        results.append({**params, "epochs": len(history.history["loss"]), **val_metrics})
        print(f"  hidden={hidden:<3} dropout={dropout} lr={lr:<6} -> "
              f"val acc {val_metrics['accuracy']:.3f}  AUC {val_metrics['auc']:.3f}  "
              f"F1(at risk) {val_metrics['f1_at_risk']:.3f}")

    # Best = highest F1 on the at-risk class (the students the app exists to find)
    best = max(results, key=lambda r: (r["f1_at_risk"], r["auc"]))
    best_params = {k: best[k] for k in GRID}
    model, _ = train_one(X_tr, y_tr, X_val, y_val, class_weight, **best_params)
    test_metrics, test_pred = evaluate(model, X_te, y_te)
    return {"model": model, "prep": prep, "best_params": best_params, "tuning": results,
            "test": test_metrics, "y_test": y_te, "test_pred": test_pred,
            "baseline_accuracy": float(y_te.mean()), "class_weight": class_weight}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", default=os.path.join(HERE, "data", "Student data.csv"))
    args = parser.parse_args()

    df = pm.load_dataset(args.data)
    print(f"Loaded {len(df)} students | persisted: {df[pm.TARGET].mean():.1%}")
    print("Missing values:", {c: int(n) for c, n in df.isna().sum().items() if n})

    print("\nTuning (all features):")
    main_run = run_experiment(df)

    print("\nComparison - without second-term GPA (an 'after first term' early-warning model):")
    best_grid = {k: [v] for k, v in main_run["best_params"].items()}   # reuse the best settings
    early_run = run_experiment(df, drop_columns=["second_term_gpa"], grid=best_grid)

    t = main_run["test"]
    print("\n=== Final model (test set, never seen during training or tuning) ===")
    print("Best hyperparameters:", main_run["best_params"])
    print(f"Accuracy {t['accuracy']:.3f} (baseline 'always persists' {main_run['baseline_accuracy']:.3f})"
          f" | AUC {t['auc']:.3f} | F1 at-risk {t['f1_at_risk']:.3f}")
    print(classification_report(main_run["y_test"], main_run["test_pred"],
                                target_names=["at risk (0)", "persists (1)"]))
    print("Confusion matrix (rows = actual, cols = predicted):")
    print(confusion_matrix(main_run["y_test"], main_run["test_pred"]))
    e = early_run["test"]
    print(f"\nWithout second-term GPA: accuracy {e['accuracy']:.3f} | AUC {e['auc']:.3f} "
          f"| F1 at-risk {e['f1_at_risk']:.3f}")

    os.makedirs(ARTIFACTS, exist_ok=True)
    main_run["model"].save(os.path.join(ARTIFACTS, "persistence_model.keras"))
    prep = dict(main_run["prep"], feature_names=pm.feature_names(main_run["prep"]), threshold=0.5)
    with open(os.path.join(ARTIFACTS, "preprocessing.json"), "w") as f:
        json.dump(prep, f, indent=2)
    with open(os.path.join(ARTIFACTS, "metrics.json"), "w") as f:
        json.dump({"best_params": main_run["best_params"], "test": t,
                   "baseline_accuracy": main_run["baseline_accuracy"],
                   "class_weight": main_run["class_weight"],
                   "confusion_matrix": confusion_matrix(main_run["y_test"], main_run["test_pred"]).tolist(),
                   "without_second_term_gpa": e, "tuning": main_run["tuning"]}, f, indent=2)
    print(f"\nSaved model and preprocessing to {ARTIFACTS}")


if __name__ == "__main__":
    main()
