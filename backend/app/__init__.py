"""Flask application factory for the StartupGrowth RAG backend."""

from __future__ import annotations

from flask import Flask, current_app, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from .config import get_config
from .routes import error_response
from .routes.assistant import bp as assistant_bp
from .routes.documents import bp as documents_bp
from .routes.health import bp as health_bp
from .services.admin_auth import SupabaseAdminVerifier
from .services.client_ip import (
    TrustedClientIPMiddleware,
    normalize_trusted_client_ip_header,
)
from .services.gemini import GeminiClient
from .services.rate_limit import SlidingWindowRateLimiter
from .services.vector_store import VectorStore


def create_app(
    config_overrides: dict | None = None,
    gemini_client=None,
    vector_store=None,
    admin_verifier=None,
) -> Flask:
    config = get_config(config_overrides)
    app = Flask(__name__)
    app.config.update(config)
    app.config["MAX_CONTENT_LENGTH"] = int(config["MAX_PDF_BYTES"]) + 1024 * 1024
    app.json.ensure_ascii = False

    trusted_ip_header = normalize_trusted_client_ip_header(
        config.get("TRUSTED_CLIENT_IP_HEADER")
    )
    app.config["TRUSTED_CLIENT_IP_HEADER"] = trusted_ip_header
    if trusted_ip_header:
        app.wsgi_app = TrustedClientIPMiddleware(app.wsgi_app, trusted_ip_header)

    origins = config.get("FRONTEND_ORIGINS") or []
    CORS(
        app,
        resources={r"/api/*": {"origins": origins}},
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "OPTIONS"],
    )

    app.extensions["gemini"] = gemini_client or GeminiClient(
        api_key=config["GEMINI_API_KEY"],
        chat_model=config["GEMINI_MODEL"],
        embedding_model=config["GEMINI_EMBEDDING_MODEL"],
        embedding_dimensions=config["GEMINI_EMBEDDING_DIMENSIONS"],
        base_url=config["GEMINI_API_BASE_URL"],
        timeout=config["GEMINI_TIMEOUT_SECONDS"],
    )
    app.extensions["vector_store"] = vector_store or VectorStore(
        persist_dir=config["CHROMA_DIR"],
        collection_name=config["CHROMA_COLLECTION"],
    )
    app.extensions["admin_verifier"] = admin_verifier or SupabaseAdminVerifier(
        supabase_url=config["SUPABASE_URL"],
        supabase_anon_key=config["SUPABASE_ANON_KEY"],
    )
    window_seconds = int(config["RATE_LIMIT_WINDOW_SECONDS"])
    app.extensions["rate_limiters"] = {
        "ask": SlidingWindowRateLimiter(
            config["RATE_LIMIT_ASK_PER_MINUTE"], window_seconds
        ),
        "retrieve": SlidingWindowRateLimiter(
            config["RATE_LIMIT_RETRIEVE_PER_MINUTE"], window_seconds
        ),
    }

    app.register_blueprint(health_bp)
    app.register_blueprint(documents_bp)
    app.register_blueprint(assistant_bp)

    @app.errorhandler(HTTPException)
    def handle_http_error(error: HTTPException):
        if request.path.startswith("/api/"):
            if error.code == 413:
                return error_response(
                    413,
                    "payload_too_large",
                    f"The upload must be {current_app.config['MAX_PDF_MB']} MB or smaller.",
                )
            if error.code == 404:
                return error_response(404, "not_found", "API endpoint not found.")
            if error.code == 405:
                return error_response(405, "method_not_allowed", "Method not allowed.")
            return error_response(
                error.code or 400,
                "request_error",
                error.description or "The request could not be completed.",
            )
        return error

    @app.errorhandler(Exception)
    def handle_unexpected_error(error: Exception):
        if isinstance(error, HTTPException):
            return handle_http_error(error)
        current_app.logger.exception("Unhandled API error")
        if request.path.startswith("/api/"):
            return error_response(
                500,
                "internal_error",
                "The server could not complete the request.",
            )
        return "Internal server error", 500

    return app
