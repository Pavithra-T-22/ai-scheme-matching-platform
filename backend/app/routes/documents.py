"""Administrator-only official scheme PDF upload and listing."""

from __future__ import annotations

import hashlib
import re
from datetime import datetime, timezone
from urllib.parse import urlparse

from flask import Blueprint, current_app, jsonify, request

from ..services.admin_auth import AdminAuthError
from ..services.gemini import GeminiError
from ..services.pdf_ingest import (
    ALLOWED_MIME_TYPES,
    PdfValidationError,
    build_chunks,
    extract_pdf_pages,
    validate_pdf_bytes,
)
from . import error_response

bp = Blueprint("documents", __name__, url_prefix="/api/documents")

SAMPLE_WORDS = re.compile(r"\b(sample|demo|fictional|dummy|fake)\b", re.IGNORECASE)
BLOCKED_HOSTS = {
    "localhost",
    "127.0.0.1",
    "::1",
    "example.com",
    "www.example.com",
    "example.org",
    "www.example.org",
}
BLOCKED_SUFFIXES = (".test", ".example", ".invalid", ".local")


def _clean_field(form, name: str, max_length: int) -> str:
    value = form.get(name, "")
    if not isinstance(value, str):
        return ""
    value = value.strip()
    if len(value) > max_length:
        return ""
    return value


def _validate_metadata(form) -> dict[str, str]:
    errors: dict[str, str] = {}

    document_name = _clean_field(form, "document_name", 200)
    scheme_name = _clean_field(form, "scheme_name", 200)
    official_source_url = _clean_field(form, "official_source_url", 2000)
    source_title = _clean_field(form, "source_title", 200) or document_name
    verification_date = _clean_field(form, "verification_date", 60)
    language = (_clean_field(form, "language", 10) or "en").lower()

    if len(document_name) < 2:
        errors["document_name"] = "Enter the official document name."
    if len(scheme_name) < 2:
        errors["scheme_name"] = "Enter the official scheme name."
    if not official_source_url:
        errors["official_source_url"] = "Enter the official source URL."
    if len(source_title) < 2:
        errors["source_title"] = "Enter a source title."

    for field_name, value in (
        ("document_name", document_name),
        ("scheme_name", scheme_name),
        ("source_title", source_title),
    ):
        if value and SAMPLE_WORDS.search(value):
            errors[field_name] = (
                "Sample, demo, fictional or fake records cannot be added to the "
                "verified knowledge base."
            )

    if official_source_url:
        parsed = urlparse(official_source_url)
        hostname = (parsed.hostname or "").lower()
        if parsed.scheme not in ("http", "https") or not hostname:
            errors["official_source_url"] = "Enter a valid http or https URL."
        elif hostname in BLOCKED_HOSTS or hostname.endswith(BLOCKED_SUFFIXES):
            errors["official_source_url"] = "Use a real official source URL."
        elif SAMPLE_WORDS.search(hostname):
            errors["official_source_url"] = "Use a real official source URL."

    if verification_date:
        try:
            datetime.strptime(verification_date, "%Y-%m-%d")
        except ValueError:
            errors["verification_date"] = "Use the date format YYYY-MM-DD."

    if language not in ("en", "ta", "hi"):
        errors["language"] = "Choose English, Tamil or Hindi."

    if errors:
        first_message = next(iter(errors.values()))
        raise ValueError(first_message)

    return {
        "document_name": document_name,
        "scheme_name": scheme_name,
        "official_source_url": official_source_url,
        "source_title": source_title,
        "verification_date": verification_date or "Not stated",
        "language": language,
    }


def _check_admin():
    verifier = current_app.extensions["admin_verifier"]
    return verifier.verify(request.headers.get("Authorization"))


@bp.post("/upload")
def upload_document():
    config = current_app.config

    try:
        admin = _check_admin()
    except AdminAuthError as exc:
        return error_response(exc.status_code, exc.code, exc.message)

    try:
        metadata = _validate_metadata(request.form)
    except ValueError as exc:
        return error_response(400, "invalid_metadata", str(exc))

    upload = request.files.get("file") or request.files.get("pdf")
    if upload is None:
        return error_response(400, "missing_file", "Attach a PDF file in the file field.")

    filename = (upload.filename or "").strip()
    if not filename.lower().endswith(".pdf"):
        return error_response(400, "invalid_pdf_type", "Only PDF files are accepted.")

    mimetype = (upload.mimetype or "").lower()
    if mimetype and mimetype not in ALLOWED_MIME_TYPES:
        return error_response(400, "invalid_pdf_type", "Only PDF files are accepted.")

    max_bytes = int(config["MAX_PDF_BYTES"])
    pdf_bytes = upload.stream.read(max_bytes + 1)
    if len(pdf_bytes) > max_bytes:
        return error_response(
            413,
            "pdf_too_large",
            f"The PDF file must be {config['MAX_PDF_MB']} MB or smaller.",
        )

    try:
        validate_pdf_bytes(pdf_bytes, max_bytes)
    except PdfValidationError as exc:
        return error_response(400, "invalid_pdf", str(exc))

    document_id = hashlib.sha256(pdf_bytes).hexdigest()
    store = current_app.extensions["vector_store"]

    if store.has_document(document_id):
        return error_response(
            409,
            "duplicate_document",
            "This exact PDF is already indexed in the knowledge base.",
        )

    try:
        pages = extract_pdf_pages(pdf_bytes, max_pages=int(config["MAX_PDF_PAGES"]))
    except PdfValidationError as exc:
        return error_response(422, "pdf_text_unavailable", str(exc))

    chunks = build_chunks(
        pages,
        chunk_size=int(config["CHUNK_SIZE"]),
        overlap=int(config["CHUNK_OVERLAP"]),
    )
    if not chunks:
        return error_response(
            422,
            "pdf_text_unavailable",
            "No readable text was found in this PDF.",
        )

    gemini = current_app.extensions["gemini"]
    try:
        embeddings = gemini.embed_documents([chunk["text"] for chunk in chunks])
    except GeminiError as exc:
        return error_response(exc.status_code, exc.code, exc.message)

    stored_metadata = {
        **metadata,
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
        "uploaded_by": admin.get("id", ""),
        "embedding_model": config["GEMINI_EMBEDDING_MODEL"],
    }

    try:
        indexed = store.add_chunks(
            document_id=document_id,
            chunks=chunks,
            embeddings=embeddings,
            metadata=stored_metadata,
        )
    except Exception:
        current_app.logger.exception("Could not store document chunks in ChromaDB")
        return error_response(
            500,
            "indexing_failed",
            "The document could not be stored in the knowledge base.",
        )

    return (
        jsonify(
            {
                "document": {
                    "document_id": document_id,
                    "document_name": stored_metadata["document_name"],
                    "scheme_name": stored_metadata["scheme_name"],
                    "source_title": stored_metadata["source_title"],
                    "official_source_url": stored_metadata["official_source_url"],
                    "verification_date": stored_metadata["verification_date"],
                    "language": stored_metadata["language"],
                    "pages": [page["page"] for page in pages],
                    "chunk_count": indexed,
                    "uploaded_at": stored_metadata["uploaded_at"],
                },
                "chunks_indexed": indexed,
            }
        ),
        201,
    )


@bp.get("")
def list_documents():
    try:
        _check_admin()
    except AdminAuthError as exc:
        return error_response(exc.status_code, exc.code, exc.message)

    store = current_app.extensions["vector_store"]
    documents = store.list_documents()
    return jsonify(
        {
            "documents": documents,
            "document_count": len(documents),
            "chunk_count": store.count_chunks(),
        }
    )
