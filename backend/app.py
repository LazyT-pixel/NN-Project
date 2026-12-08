from flask import Flask, jsonify
from flask_cors import CORS

import config
from controllers.prediction_controller import bp as predictions_bp
from models.db import init_db
from services.model_service import model_service


def create_app():
    app = Flask(__name__)
    CORS(app)  # the React dev server runs on a different port

    init_db()
    app.register_blueprint(predictions_bp)

    @app.get("/health")
    def health():
        return jsonify({"status": "ok"})

    @app.get("/model/status")
    def model_status():
        return jsonify(
            {
                "mode": model_service.mode,
                "load_error": model_service.load_error,
            }
        )

    return app


app = create_app()

if __name__ == "__main__":
    # localhost only: the debugger must never be reachable from the network
    app.run(host="127.0.0.1", port=5000, debug=config.DEBUG)
