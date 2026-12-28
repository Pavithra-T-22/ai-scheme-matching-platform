"""Verify administrator uploads through Supabase Auth and existing RLS."""

from __future__ import annotations

from typing import Any

import requests


class AdminAuthError(Exception):
    def __init__(self, status_code: int, code: str, message: str):
        self.status_code = status_code
        self.code = code
        self.message = message
        super().__init__(message)


class SupabaseAdminVerifier:
    """Use the caller's own Supabase token and the existing profiles RLS.

    No service role key is needed. The user's token can read their own
    profiles row. The row role must be 'admin'. RLS policies are not changed.
    """

    def __init__(
        self,
        supabase_url: str,
        supabase_anon_key: str,
        timeout: int = 10,
        session: requests.Session | None = None,
    ):
        self.supabase_url = (supabase_url or "").rstrip("/")
        self.supabase_anon_key = supabase_anon_key or ""
        self.timeout = timeout
        self.session = session or requests.Session()

    def _headers(self, token: str) -> dict[str, str]:
        return {
            "apikey": self.supabase_anon_key,
            "Authorization": f"Bearer {token}",
        }

    def verify(self, authorization_header: str | None) -> dict[str, Any]:
        if not authorization_header or not authorization_header.lower().startswith(
            "bearer "
        ):
            raise AdminAuthError(
                401,
                "admin_auth_required",
                "Sign in as an administrator to upload documents.",
            )

        token = authorization_header[7:].strip()
        if not token:
            raise AdminAuthError(
                401,
                "admin_auth_required",
                "Sign in as an administrator to upload documents.",
            )

        if not self.supabase_url or not self.supabase_anon_key:
            raise AdminAuthError(
                503,
                "supabase_not_configured",
                "Administrator sign-in is not configured on the backend.",
            )

        headers = self._headers(token)

        try:
            user_response = self.session.get(
                f"{self.supabase_url}/auth/v1/user",
                headers=headers,
                timeout=self.timeout,
            )
        except requests.RequestException as exc:
            raise AdminAuthError(
                503,
                "supabase_unavailable",
                "Could not reach the authentication service now.",
            ) from exc

        if user_response.status_code != 200:
            raise AdminAuthError(
                401,
                "admin_session_invalid",
                "The administrator session is not valid or has expired.",
            )

        try:
            user_data = user_response.json()
        except ValueError as exc:
            raise AdminAuthError(
                401,
                "admin_session_invalid",
                "The administrator session is not valid or has expired.",
            ) from exc

        user_id = str((user_data or {}).get("id", "")).strip()
        if not user_id:
            raise AdminAuthError(
                401,
                "admin_session_invalid",
                "The administrator session is not valid or has expired.",
            )

        try:
            profile_response = self.session.get(
                f"{self.supabase_url}/rest/v1/profiles",
                headers=headers,
                params={"id": f"eq.{user_id}", "select": "role"},
                timeout=self.timeout,
            )
        except requests.RequestException as exc:
            raise AdminAuthError(
                503,
                "supabase_unavailable",
                "Could not reach the profile service now.",
            ) from exc

        if profile_response.status_code in (401, 403):
            raise AdminAuthError(
                403,
                "admin_access_denied",
                "Administrator access is required to upload documents.",
            )
        if profile_response.status_code != 200:
            raise AdminAuthError(
                503,
                "supabase_unavailable",
                "Could not check administrator access now.",
            )

        try:
            rows = profile_response.json()
        except ValueError as exc:
            raise AdminAuthError(
                503,
                "supabase_unavailable",
                "Could not check administrator access now.",
            ) from exc

        role = ""
        if isinstance(rows, list) and rows and isinstance(rows[0], dict):
            role = str(rows[0].get("role", ""))

        if role != "admin":
            raise AdminAuthError(
                403,
                "admin_access_denied",
                "Administrator access is required to upload documents.",
            )

        return {"id": user_id, "role": role}
