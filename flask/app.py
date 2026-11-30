import os

from dotenv import load_dotenv

load_dotenv()  # before importing auth, which reads FAABLE_AUTH_* at import time

from flask import Flask, g, jsonify  # noqa: E402
from flask_cors import CORS  # noqa: E402

from auth import require_auth, require_scope  # noqa: E402

app = Flask(__name__)

# Bearer tokens, no cookies: any origin may call /api/*, sending the Authorization header.
CORS(app, resources={r"/api/*": {"origins": "*"}}, allow_headers=["Authorization", "Content-Type"])


@app.get("/api/public")
def public():
    return jsonify(message="Public endpoint: no token needed.")


@app.get("/api/private")
@require_auth
def private():
    return jsonify(
        message="You sent a valid access token.",
        sub=g.claims["sub"],
        scope=g.claims.get("scope", ""),
        permissions=g.claims.get("permissions", ""),
    )


@app.get("/api/orders")
@require_scope("read:orders")
def orders():
    return jsonify(
        orders=[
            {"id": "ord_1001", "item": "Coffee beans", "total": 18.5},
            {"id": "ord_1002", "item": "Grinder", "total": 89.0},
        ],
        sub=g.claims["sub"],
    )


if __name__ == "__main__":
    # Development server only; see the README for gunicorn.
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "8000")), debug=True)
