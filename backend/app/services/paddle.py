"""Paddle / Lemon Squeezy webhook verification helpers."""

import hashlib
import hmac

from ..config import settings


def verify_paddle_signature(raw_body: bytes, signature_header: str | None) -> bool:
    """Verify Paddle webhook HMAC when PADDLE_WEBHOOK_SECRET is configured."""
    if not settings.PADDLE_WEBHOOK_SECRET:
        return True
    if not signature_header:
        return False
    # Supports direct hex HMAC or Paddle ts=...;h1=... format
    h1 = signature_header
    if "h1=" in signature_header:
        parts = dict(
            kv.split("=", 1) for kv in signature_header.split(";") if "=" in kv
        )
        h1 = parts.get("h1", "")
    expected = hmac.new(
        settings.PADDLE_WEBHOOK_SECRET.encode("utf-8"),
        raw_body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, h1)
