"""Localhost Origin and Host guards for Dev Toolbench backend."""

from __future__ import annotations

import re

_LOCAL_ORIGIN = re.compile(r"https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?")


def is_own_origin(origin: str | None, host: str | None) -> bool:
    """Requests without an Origin don't come from a web page. A page must be served
    from a local loopback origin (Vite dev port or the backend's own Host)."""
    if origin is None:
        return True
    if not host or _LOCAL_ORIGIN.fullmatch(origin) is None:
        return False
    # Allow same-origin or local Vite dev server (localhost / 127.0.0.1)
    origin_host = origin.split("://", 1)[1].lower()
    host_only = host.split(":", 1)[0].lower()
    origin_host_only = origin_host.split(":", 1)[0].lower()
    return origin_host_only in ("127.0.0.1", "localhost", "[::1]") and host_only in (
        "127.0.0.1",
        "localhost",
        "[::1]",
    )
