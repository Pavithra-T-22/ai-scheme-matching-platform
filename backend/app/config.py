"""Backend configuration loaded from environment variables only."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

from .services.client_ip import normalize_trusted_client_ip_header

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_DIR.parent

DEFAULT_FRONTEND_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]


def _load_environment() -> None:
    # Real secrets belong in backend/.env or the backend process environment.
    # The root .env.local file is only a local fallback for the public Supabase
    # URL and anon key. It never contains the Gemini key.
    load_dotenv(BACKEND_DIR / ".env", override=False)
    load_dotenv(REPO_ROOT / ".env.local", override=False)


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        return int(raw)
    except ValueError:
        return default


def _env_float(name: str, default: float) -> float:
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        return float(raw)
    except ValueError:
        return default


def _env_list(name: str, default: list[str]) -> list[str]:
    raw = os.getenv(name, "").strip()
    if not raw:
        return list(default)
    values = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    return values or list(default)


def get_config(overrides: dict | None = None) -> dict:
    """Return Flask config values. No secret is ever sent to the frontend."""

    _load_environment()

    chroma_dir = os.getenv("CHROMA_DIR", "").strip()
    if not chroma_dir:
        chroma_dir = str(BACKEND_DIR / "data" / "chroma")
    elif not os.path.isabs(chroma_dir):
        chroma_dir = str((BACKEND_DIR / chroma_dir).resolve())

    config = {
        # Gemini
        "GEMINI_API_KEY": os.getenv("GEMINI_API_KEY", "").strip(),
        "GEMINI_MODEL": os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
        or "gemini-3.5-flash-lite",
        "GEMINI_EMBEDDING_MODEL": os.getenv(
            "GEMINI_EMBEDDING_MODEL", "gemini-embedding-001"
        ).strip()
        or "gemini-embedding-001",
        "GEMINI_EMBEDDING_DIMENSIONS": _env_int("GEMINI_EMBEDDING_DIMENSIONS", 768),
        "GEMINI_API_BASE_URL": os.getenv(
            "GEMINI_API_BASE_URL",
            "https://generativelanguage.googleapis.com/v1beta",
        )
        .strip()
        .rstrip("/")
        or "https://generativelanguage.googleapis.com/v1beta",
        "GEMINI_TIMEOUT_SECONDS": _env_int("GEMINI_TIMEOUT_SECONDS", 45),
        # Supabase admin check. Only the public anon key is needed because the
        # caller's own access token is sent and existing RLS checks the row.
        "SUPABASE_URL": (
            os.getenv("SUPABASE_URL", "").strip()
            or os.getenv("VITE_SUPABASE_URL", "").strip()
        ).rstrip("/"),
        "SUPABASE_ANON_KEY": (
            os.getenv("SUPABASE_ANON_KEY", "").strip()
            or os.getenv("VITE_SUPABASE_ANON_KEY", "").strip()
        ),
        # Browser origins allowed to call /api/*.
        "FRONTEND_ORIGINS": _env_list("FRONTEND_ORIGINS", DEFAULT_FRONTEND_ORIGINS),
        # Vector store and RAG
        "CHROMA_DIR": chroma_dir,
        "CHROMA_COLLECTION": os.getenv(
            "CHROMA_COLLECTION", "verified_scheme_documents"
        ).strip()
        or "verified_scheme_documents",
        "RAG_TOP_K": max(1, min(_env_int("RAG_TOP_K", 5), 10)),
        "RAG_MIN_SIMILARITY": min(
            1.0, max(0.0, _env_float("RAG_MIN_SIMILARITY", 0.45))
        ),
        "CHUNK_SIZE": max(400, _env_int("CHUNK_SIZE", 1100)),
        "CHUNK_OVERLAP": max(0, _env_int("CHUNK_OVERLAP", 180)),
        # Public AI endpoint rate limits (per client IP) and proxy handling.
        "RATE_LIMIT_ASK_PER_MINUTE": max(
            1, _env_int("RATE_LIMIT_ASK_PER_MINUTE", 20)
        ),
        "RATE_LIMIT_RETRIEVE_PER_MINUTE": max(
            1, _env_int("RATE_LIMIT_RETRIEVE_PER_MINUTE", 30)
        ),
        "RATE_LIMIT_WINDOW_SECONDS": max(
            1, _env_int("RATE_LIMIT_WINDOW_SECONDS", 60)
        ),
        # Header set by the hosting edge for the real client IP. Empty locally.
        # Only CF-Connecting-IP is accepted; X-Forwarded-For is never trusted.
        "TRUSTED_CLIENT_IP_HEADER": normalize_trusted_client_ip_header(
            os.getenv("TRUSTED_CLIENT_IP_HEADER", "")
        ),
        # Upload limits
        "MAX_PDF_MB": max(1, _env_int("MAX_PDF_MB", 15)),
        "MAX_PDF_PAGES": max(1, _env_int("MAX_PDF_PAGES", 200)),
        "MAX_QUESTION_CHARS": max(20, _env_int("MAX_QUESTION_CHARS", 1200)),
        "SUPPORTED_LANGUAGES": ("en", "ta", "hi"),
    }
    config["MAX_PDF_BYTES"] = config["MAX_PDF_MB"] * 1024 * 1024

    if overrides:
        config.update(overrides)

    return config
