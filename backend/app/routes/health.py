"""Health and status endpoint."""

from __future__ import annotations

from flask import Blueprint, current_app, jsonify

bp = Blueprint("health", __name__)


@bp.get("/api/health")
def health():
    gemini = current_app.extensions["gemini"]
    store = current_app.extensions["vector_store"]
    config = current_app.config

    documents = store.list_documents()
    chunk_count = store.count_chunks()
    gemini_configured = bool(gemini.is_configured)

    if not gemini_configured:
        status = "needs_gemini_key"
    elif not chunk_count:
        status = "needs_documents"
    else:
        status = "ready"

    return jsonify(
        {
            "status": status,
            "service": "StartupGrowth AI backend",
            "gemini_configured": gemini_configured,
            "documents_indexed": len(documents),
            "chunks_indexed": chunk_count,
            "embedding_model": config["GEMINI_EMBEDDING_MODEL"],
            "chat_model": config["GEMINI_MODEL"],
            "supported_languages": list(config["SUPPORTED_LANGUAGES"]),
            "official_documents_only": True,
            "application_processing": False,
        }
    )
