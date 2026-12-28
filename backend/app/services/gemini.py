"""Minimal Gemini REST client for embeddings and grounded answers.

The API key stays in the backend process. It is sent only in the
`x-goog-api-key` header and is never logged or returned to the browser.
"""

from __future__ import annotations

from typing import Any

import requests

GEMINI_ERROR_MESSAGES = {
    "gemini_not_configured": "The Gemini API key is not configured on the backend.",
    "gemini_auth_failed": "The Gemini API key was rejected. Check the backend key.",
    "gemini_rate_limited": "The Gemini service is busy. Wait a moment and try again.",
    "gemini_unavailable": "The Gemini service is not reachable now. Try again later.",
    "gemini_timeout": "The Gemini service took too long to answer. Try again.",
    "gemini_request_failed": "The Gemini request failed. Try again later.",
    "gemini_invalid_response": "The Gemini service returned an unexpected response.",
    "gemini_blocked": "The answer could not be generated from the available documents.",
}


class GeminiError(Exception):
    """Safe error that can be shown to a user."""

    def __init__(self, code: str, status_code: int = 503, message: str | None = None):
        self.code = code
        self.status_code = status_code
        self.message = message or GEMINI_ERROR_MESSAGES.get(
            code, "The Gemini request failed."
        )
        super().__init__(self.message)


class GeminiClient:
    def __init__(
        self,
        api_key: str,
        chat_model: str,
        embedding_model: str,
        embedding_dimensions: int,
        base_url: str,
        timeout: int = 45,
        session: requests.Session | None = None,
    ):
        self.api_key = (api_key or "").strip()
        self.chat_model = chat_model
        self.embedding_model = embedding_model
        self.embedding_dimensions = int(embedding_dimensions)
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.session = session or requests.Session()

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key)

    def _require_key(self) -> dict[str, str]:
        if not self.api_key:
            raise GeminiError("gemini_not_configured", 503)
        return {
            "x-goog-api-key": self.api_key,
            "Content-Type": "application/json",
        }

    def _post(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
        headers = self._require_key()
        url = f"{self.base_url}/{path.lstrip('/')}"

        try:
            response = self.session.post(
                url, headers=headers, json=payload, timeout=self.timeout
            )
        except requests.Timeout as exc:
            raise GeminiError("gemini_timeout", 504) from exc
        except requests.RequestException as exc:
            raise GeminiError("gemini_unavailable", 503) from exc

        if response.status_code in (401, 403):
            raise GeminiError("gemini_auth_failed", 503)
        if response.status_code == 429:
            raise GeminiError("gemini_rate_limited", 429)
        if response.status_code >= 500:
            raise GeminiError("gemini_unavailable", 503)
        if response.status_code >= 400:
            raise GeminiError("gemini_request_failed", 502)

        try:
            data = response.json()
        except ValueError as exc:
            raise GeminiError("gemini_invalid_response", 502) from exc

        if not isinstance(data, dict):
            raise GeminiError("gemini_invalid_response", 502)
        return data

    def _check_vector(self, values: Any) -> list[float]:
        if not isinstance(values, list) or not values:
            raise GeminiError("gemini_invalid_response", 502)
        try:
            vector = [float(value) for value in values]
        except (TypeError, ValueError) as exc:
            raise GeminiError("gemini_invalid_response", 502) from exc
        if len(vector) != self.embedding_dimensions:
            raise GeminiError(
                "gemini_invalid_response",
                502,
                "The embedding size does not match GEMINI_EMBEDDING_DIMENSIONS.",
            )
        return vector

    def embed_query(self, text: str) -> list[float]:
        payload = {
            "model": f"models/{self.embedding_model}",
            "content": {"parts": [{"text": text}]},
            "taskType": "RETRIEVAL_QUERY",
            "outputDimensionality": self.embedding_dimensions,
        }
        data = self._post(
            f"models/{self.embedding_model}:embedContent",
            payload,
        )
        return self._check_vector((data.get("embedding") or {}).get("values"))

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []

        vectors: list[list[float]] = []
        batch_size = 100

        for start in range(0, len(texts), batch_size):
            batch = texts[start : start + batch_size]
            payload = {
                "requests": [
                    {
                        "model": f"models/{self.embedding_model}",
                        "content": {"parts": [{"text": text}]},
                        "taskType": "RETRIEVAL_DOCUMENT",
                        "outputDimensionality": self.embedding_dimensions,
                    }
                    for text in batch
                ]
            }
            data = self._post(
                f"models/{self.embedding_model}:batchEmbedContents",
                payload,
            )
            embeddings = data.get("embeddings")
            if not isinstance(embeddings, list) or len(embeddings) != len(batch):
                raise GeminiError("gemini_invalid_response", 502)

            for item in embeddings:
                vectors.append(self._check_vector((item or {}).get("values")))

        return vectors

    def generate_answer(self, system_prompt: str, user_prompt: str) -> str:
        payload = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": user_prompt}],
                }
            ],
            "generationConfig": {
                "temperature": 0.0,
                "topP": 0.9,
                "maxOutputTokens": 1024,
            },
        }
        data = self._post(
            f"models/{self.chat_model}:generateContent",
            payload,
        )

        candidates = data.get("candidates")
        if not isinstance(candidates, list) or not candidates:
            raise GeminiError("gemini_blocked", 502)

        content = (candidates[0] or {}).get("content") or {}
        parts = content.get("parts") or []
        text = "".join(
            str(part.get("text", ""))
            for part in parts
            if isinstance(part, dict) and not part.get("thought")
        ).strip()

        if not text:
            raise GeminiError("gemini_invalid_response", 502)
        return text
