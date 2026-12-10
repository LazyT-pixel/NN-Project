"""Wraps the trained model in /model for use by the API.

Aidan's model/predict.py exposes PersistencePredictor, which handles all
preprocessing (imputation, one-hot encoding, missing-value flags) exactly
as in training. We load it once at startup and reuse it per request.

If the artifacts or TensorFlow are missing, the server refuses to start,
so a demo can never run on fake predictions by accident. For frontend
work without TensorFlow, start with ALLOW_MOCK=1 to use a deterministic
mock instead (a loud warning is printed).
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
        if self.predictor is None:
            if not config.ALLOW_MOCK:
                raise RuntimeError(
                    "Could not load the trained model: " + str(self.load_error) + "\n"
                    "Check that TensorFlow >= 2.16 is installed (Python 3.10-3.12) and that "
                    "model/artifacts exists. To run with a FAKE model for frontend work only, "
                    "start with ALLOW_MOCK=1."
                )
            print("\n" + "!" * 70 +
                  "\n  WARNING: MOCK MODE - predictions are FAKE (not the neural network)."
                  f"\n  Reason: {self.load_error}\n" + "!" * 70 + "\n", file=sys.stderr)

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
