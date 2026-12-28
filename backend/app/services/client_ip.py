"""Resolve the client IP from a header set by the hosting proxy.

On a public Render Web Service, every request passes through Render's
Cloudflare edge before the app. The public ``onrender.com`` URL is reachable
from the internet, but it does not bypass that edge, and the app port is not
directly reachable. Cloudflare sets ``CF-Connecting-IP`` to the real client IP
and rejects or overwrites a client-supplied copy. Render forwards that header
to the app.

``X-Forwarded-For`` is not used. Render keeps client-supplied entries in that
list and appends the proxy hops, so its values cannot be trusted for rate
limiting.

This trust applies only to the hosting edge named in the deployment docs. Clear
the trusted header if the app moves to another host or another proxy topology.
"""

from __future__ import annotations

import ipaddress

TRUSTED_CLIENT_IP_HEADERS = {
    "CF-Connecting-IP": "HTTP_CF_CONNECTING_IP",
}


def normalize_trusted_client_ip_header(value: str | None) -> str:
    """Allow only headers that the hosting proxy sets and protects."""

    raw = (value or "").strip()
    if raw in TRUSTED_CLIENT_IP_HEADERS:
        return raw
    return ""


def parse_client_ip(value: str | None) -> str:
    """Return one valid IP address, or an empty string.

    Comma-separated lists and malformed values are rejected so a client cannot
    inject more than one address.
    """

    raw = (value or "").strip()
    if not raw or "," in raw:
        return ""
    try:
        return str(ipaddress.ip_address(raw))
    except ValueError:
        return ""


class TrustedClientIPMiddleware:
    """Replace the socket peer address with the proxy-set client IP.

    The header is used only when the app is configured for the hosting proxy.
    Locally, with no trusted header configured, forwarded headers are ignored.
    """

    def __init__(self, app, header_name: str):
        self.app = app
        self.header_name = normalize_trusted_client_ip_header(header_name)

    def __call__(self, environ, start_response):
        wsgi_key = TRUSTED_CLIENT_IP_HEADERS.get(self.header_name)
        if wsgi_key:
            client_ip = parse_client_ip(environ.get(wsgi_key))
            if client_ip:
                environ["werkzeug.client_ip.orig_remote_addr"] = environ.get(
                    "REMOTE_ADDR"
                )
                environ["REMOTE_ADDR"] = client_ip
        return self.app(environ, start_response)
