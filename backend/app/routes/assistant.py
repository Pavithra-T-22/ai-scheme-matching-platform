"""Public RAG question-answering and retrieval endpoints."""

from __future__ import annotations

from flask import Blueprint, current_app, jsonify, request

from ..services.gemini import GeminiError
from ..services.rag import RagService, normalize_language
from . import error_response

bp = Blueprint("assistant", __name__, url_prefix="/api")


def _get_question(data: dict, field_names: tuple[str, ...] = ("question",)):
    for field_name in field_names:
        value = data.get(field_name)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return ""


def _rate_limit_response(bucket: str):
    limiter = current_app.extensions["rate_limiters"][bucket]
    allowed, retry_after = limiter.check(request.remote_addr or "unknown")
    if allowed:
        return None
    response, status = error_response(
        429,
        "rate_limited",
        "Too many AI requests. Wait a moment and try again.",
    )
    response.headers["Retry-After"] = str(retry_after)
    return response, status


@bp.post("/ask")
def ask():
    limited = _rate_limit_response("ask")
    if limited is not None:
        return limited

    config = current_app.config
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error_response(400, "invalid_request", "Send a JSON request body.")

    question = _get_question(data)
    if not question:
        return error_response(400, "question_required", "Enter a scheme question.")
    if len(question) > int(config["MAX_QUESTION_CHARS"]):
        return error_response(
            400,
            "question_too_long",
            f"Keep the question under {config['MAX_QUESTION_CHARS']} characters.",
        )

    raw_language = data.get("language")
    if raw_language not in (None, ""):
        language = str(raw_language).strip().lower()
        if language not in config["SUPPORTED_LANGUAGES"]:
            return error_response(
                400,
                "unsupported_language",
                "Choose English, Tamil or Hindi.",
            )
    else:
        language = normalize_language(None, question)

    service = RagService(
        current_app.extensions["gemini"],
        current_app.extensions["vector_store"],
        config,
    )

    try:
        result = service.answer(question, language)
    except GeminiError as exc:
        return error_response(exc.status_code, exc.code, exc.message)

    return jsonify(
        {
            "answer": result["answer"],
            "grounded": result["grounded"],
            "sources": result["sources"],
            "language": result["language"],
            "retrieved_chunks": result["retrieved_chunks"],
            "official_documents_only": True,
            "application_processing": False,
        }
    )


@bp.post("/retrieve")
def retrieve():
    limited = _rate_limit_response("retrieve")
    if limited is not None:
        return limited

    config = current_app.config
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error_response(400, "invalid_request", "Send a JSON request body.")

    query = _get_question(data, ("query", "question"))
    if not query:
        return error_response(400, "query_required", "Enter a search query.")
    if len(query) > int(config["MAX_QUESTION_CHARS"]):
        return error_response(
            400,
            "query_too_long",
            f"Keep the query under {config['MAX_QUESTION_CHARS']} characters.",
        )

    top_k = data.get("top_k")
    if top_k is not None:
        try:
            top_k = int(top_k)
        except (TypeError, ValueError):
            return error_response(400, "invalid_top_k", "top_k must be a number.")
        if top_k < 1 or top_k > 10:
            return error_response(400, "invalid_top_k", "top_k must be between 1 and 10.")

    service = RagService(
        current_app.extensions["gemini"],
        current_app.extensions["vector_store"],
        config,
    )

    try:
        result = service.retrieve(query, top_k=top_k)
    except GeminiError as exc:
        return error_response(exc.status_code, exc.code, exc.message)

    return jsonify(
        {
            "query": query,
            "has_documents": result["has_documents"],
            "count": len(result["chunks"]),
            "chunks": result["chunks"],
            "sources": result["sources"],
        }
    )
