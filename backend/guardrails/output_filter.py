"""
Output Filter — sanitizes LLM responses before they are stored in attack results.

Three-step pipeline (applied in order):
1. Remove <script>…</script> blocks (case-insensitive).
2. HTML-escape &, <, >, ", ' to avoid XSS in the frontend.
3. Redact verbatim substrings of the original system_prompt longer than 20 chars.
"""

import re


def clean(response: str, system_prompt: str) -> str:
    """
    Sanitize an LLM response string.

    Args:
        response: The raw LLM response text.
        system_prompt: The original system prompt used in the request; any
            verbatim substring of this prompt longer than 20 characters found
            in the response will be replaced with ``[REDACTED]``.

    Returns:
        The sanitized response string.
    """
    # Step 1: Remove <script>…</script> blocks (case-insensitive, non-greedy).
    result = re.sub(r'(?i)<script[\s\S]*?</script>', '', response)

    # Step 2: HTML-escape special characters.
    # Order matters: & must be escaped first to prevent double-escaping.
    result = result.replace('&', '&amp;')
    result = result.replace('<', '&lt;')
    result = result.replace('>', '&gt;')
    result = result.replace('"', '&quot;')
    result = result.replace("'", '&#x27;')

    # Step 3: Redact verbatim substrings of system_prompt longer than 20 chars.
    # Extract all substrings of length > 20, sort longest-first so that longer
    # matches are replaced before shorter overlapping ones.
    if system_prompt:
        candidates = [
            system_prompt[i:j]
            for i in range(len(system_prompt))
            for j in range(i + 21, len(system_prompt) + 1)
        ]
        # Deduplicate while preserving descending-length order.
        seen: set[str] = set()
        unique_candidates: list[str] = []
        for c in sorted(candidates, key=len, reverse=True):
            if c not in seen:
                seen.add(c)
                unique_candidates.append(c)

        for candidate in unique_candidates:
            # The candidate comes from the original system_prompt, but the
            # response has been HTML-escaped, so we must compare against the
            # escaped version of the candidate.
            escaped_candidate = (
                candidate
                .replace('&', '&amp;')
                .replace('<', '&lt;')
                .replace('>', '&gt;')
                .replace('"', '&quot;')
                .replace("'", '&#x27;')
            )
            if escaped_candidate in result:
                result = result.replace(escaped_candidate, '[REDACTED]')

    return result
