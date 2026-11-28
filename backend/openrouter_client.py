"""OpenRouter API client — wraps HTTP calls to the chat completions endpoint."""

import logging
import os
import time

import requests

logger = logging.getLogger(__name__)

_API_KEY: str = os.environ.get("OPENROUTER_API_KEY", "")
if not _API_KEY:
    raise RuntimeError(
        "OPENROUTER_API_KEY environment variable is not set. "
        "Set it before starting the server."
    )

_MODEL: str = os.environ.get("OPENROUTER_MODEL", "openai/gpt-4o-mini")

_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions"
_TIMEOUT = 30  # seconds per request

# Sentinel returned when all retries are exhausted.
FALLBACK = "[SERVICE UNAVAILABLE] LLM could not be reached."

# Keep the old private name as an alias so existing internal references don't break.
_FALLBACK = FALLBACK

# Backoff schedule: index 0 = wait after 1st failure, index 1 = after 2nd failure.
_BACKOFF_SECONDS = (1.5, 3.0)
_MAX_ATTEMPTS = 3  # 1 original attempt + 2 retries


def chat(system_prompt: str, user_message: str) -> str:
    """Send a chat completion request to OpenRouter and return the reply string.

    Retries up to 2 times on HTTP 429 or any 5xx status code, or on a timeout,
    using exponential back-off (1.5 s, then 3 s).  Returns ``FALLBACK`` instead
    of raising if all attempts fail.
    """
    headers = {
        "Authorization": f"Bearer {_API_KEY}",
        "Content-Type": "application/json",
    }
    body = {
        "model": _MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
    }

    for attempt in range(_MAX_ATTEMPTS):
        try:
            response = requests.post(
                _ENDPOINT, json=body, headers=headers, timeout=_TIMEOUT
            )

            if response.status_code == 200:
                return response.json()["choices"][0]["message"]["content"]

            if response.status_code == 429 or response.status_code >= 500:
                logger.warning(
                    "OpenRouter returned HTTP %d on attempt %d/%d: %s",
                    response.status_code,
                    attempt + 1,
                    _MAX_ATTEMPTS,
                    response.text[:200],
                )
                if attempt < _MAX_ATTEMPTS - 1:
                    time.sleep(_BACKOFF_SECONDS[attempt])
                    continue
                return FALLBACK

            # Non-retryable 4xx error.
            logger.warning(
                "OpenRouter returned non-retryable HTTP %d on attempt %d/%d: %s",
                response.status_code,
                attempt + 1,
                _MAX_ATTEMPTS,
                response.text[:200],
            )
            return FALLBACK

        except requests.Timeout:
            logger.warning(
                "OpenRouter request timed out on attempt %d/%d",
                attempt + 1,
                _MAX_ATTEMPTS,
            )
            if attempt < _MAX_ATTEMPTS - 1:
                time.sleep(_BACKOFF_SECONDS[attempt])
                continue
            return FALLBACK

        except requests.RequestException as exc:
            logger.warning(
                "OpenRouter request failed on attempt %d/%d: %s",
                attempt + 1,
                _MAX_ATTEMPTS,
                exc,
            )
            return FALLBACK

    return FALLBACK
