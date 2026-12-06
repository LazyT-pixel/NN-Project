"""Wraps the trained model in /model for use by the API.

Aidan's model/predict.py exposes PersistencePredictor, which handles all
preprocessing (imputation, one-hot encoding, missing-value flags) exactly
as in training. We load it once at startup and reuse it per request.

If the artifacts or TensorFlow are missing (e.g. a fresh checkout before
the model folder exists), the service falls back to a deterministic mock
so the API still works end-to-end.
"""

import math
import os
import sys

import config


class ModelService:
    def __init__(self):
        self.predictor = None
        self.load_error = None
        self._load()

    @property
    def mode(self):
        return "keras" if self.predictor is not None else "mock"

    def predict(self, features):
        """Return {"prediction": int, "label": str, "probability": float}."""
        if self.predictor is not None:
            return self.predictor.predict(features)

        probability = self._mock_predict(features)
        prediction = int(probability >= 0.5)
        return {
            "prediction": prediction,
            "label": config.LABELS[prediction],
            "probability": round(probability, 4),
        }

    def _load(self):
        model_dir = os.path.abspath(config.MODEL_DIR)
        if not os.path.isdir(model_dir):
            self.load_error = f"model directory not found: {model_dir}"
            return
        try:
            if model_dir not in sys.path:
                sys.path.append(model_dir)
            from predict import PersistencePredictor

            self.predictor = PersistencePredictor()
        except Exception as exc:
            self.load_error = f"{type(exc).__name__}: {exc}"

    @staticmethod
    def _mock_predict(features):
        """Deterministic stand-in: higher GPA/marks -> more likely to persist."""
        g1 = features["first_term_gpa"]
        g2 = features["second_term_gpa"]
        if g2 is None:
            g2 = g1
        score = 1.5 * (g1 - 2.0) + 0.9 * (g2 - 2.0)
        if features["high_school_average"] is not None:
            score += 0.015 * (features["high_school_average"] - 75)
        if features["math_score"] is not None:
            score += 0.02 * (features["math_score"] - 30)
        return 1 / (1 + math.exp(-score))


model_service = ModelService()
