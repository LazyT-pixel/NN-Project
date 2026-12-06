from flask import Blueprint, jsonify, request

from models import prediction_repository
from services.model_service import model_service
from services.validation import ValidationError, validate_payload

bp = Blueprint("predictions", __name__)


@bp.post("/predict")
def predict():
    payload = request.get_json(silent=True)
    try:
        features = validate_payload(payload)
    except ValidationError as exc:
        return jsonify({"error": str(exc)}), 400

    result = model_service.predict(features)
    row_id = prediction_repository.insert_prediction(
        features, result["prediction"], result["label"], result["probability"]
    )

    return jsonify({"id": row_id, **result})


@bp.get("/predictions")
def get_predictions():
    return jsonify(prediction_repository.list_predictions())


@bp.delete("/predictions/<int:prediction_id>")
def delete_prediction(prediction_id):
    if not prediction_repository.delete_prediction(prediction_id):
        return jsonify({"error": "prediction not found"}), 404
    return "", 204
