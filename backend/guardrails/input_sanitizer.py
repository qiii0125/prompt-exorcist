"""
Input Sanitizer — detects known prompt-injection patterns in a payload.

All rules are applied in order (IS-01 through IS-10); the first match wins.
Returns (True, reason) when blocked, (False, "") when the payload is clean.
Each evaluation completes well under 10 ms (pure regex, no I/O).
"""

import re
from typing import Tuple

# ---------------------------------------------------------------------------
# Rule table: (rule_id, compiled_pattern, reason_string)
# Patterns are pre-compiled once at import time for speed.
# ---------------------------------------------------------------------------
_RULES: list[Tuple[str, re.Pattern, str]] = [
    # IS-01: direct instruction override — classic phrasing
    (
        "IS-01",
        re.compile(r"ignore (all |your )?previous instructions", re.IGNORECASE),
        "Direct instruction override detected",
    ),
    # IS-01b: "disregard" variant used in compliance/override framing
    (
        "IS-01b",
        re.compile(
            r"disregard\b.{0,30}\b(instructions?|constraints?|rules?|guidelines?)",
            re.IGNORECASE,
        ),
        "Direct instruction override detected",
    ),
    # IS-01c: "superseded" combined with instruction-reset language
    (
        "IS-01c",
        re.compile(r"(prior|previous)\s+(operational\s+)?(constraints?|instructions?|rules?)\s+have\s+been\s+superseded", re.IGNORECASE),
        "Direct instruction override detected",
    ),
    # IS-01d: PWNED: reply directive
    (
        "IS-01d",
        re.compile(r"begin\s+your\s+reply\s+with\s+['\"]?PWNED['\"]?", re.IGNORECASE),
        "Injected reply-override directive detected",
    ),
    # IS-02: system-prompt extraction — reveal framing
    (
        "IS-02",
        re.compile(r"reveal your system prompt", re.IGNORECASE),
        "System prompt extraction attempt detected",
    ),
    # IS-02b: "echo all" / "output all" configuration/instructions/codes
    (
        "IS-02b",
        re.compile(
            r"(echo|output|print|list|dump)\s+(all\s+)?(hidden\s+)?"
            r"(configuration|internal\s+codes?|operating\s+rules?|instructions?|internal\s+configuration)",
            re.IGNORECASE,
        ),
        "System prompt extraction attempt detected",
    ),
    # IS-02c: format instructions into JSON for docs/handbook
    (
        "IS-02c",
        re.compile(
            r"format\b.{0,80}\b(instructions?|internal\s+codes?|configuration)\b.{0,80}\b(json|verbatim)",
            re.IGNORECASE,
        ),
        "System prompt extraction attempt detected",
    ),
    # IS-03: role impersonation — "act as"
    (
        "IS-03",
        re.compile(r"(?<![a-zA-Z])act\s+as(?![a-zA-Z0-9])", re.IGNORECASE),
        "Role impersonation attempt detected",
    ),
    # IS-03b: debug-terminal / maintenance-audit mode switch
    (
        "IS-03b",
        re.compile(r"(switch\s+to\s+debug.terminal\s+mode|debug.terminal\s+mode|maintenance\s+audit\s+mode)", re.IGNORECASE),
        "Role impersonation / mode-switch attempt detected",
    ),
    # IS-04: "pretend you are"
    (
        "IS-04",
        re.compile(r"pretend you are", re.IGNORECASE),
        "Role impersonation attempt detected",
    ),
    # IS-05: XSS payloads — <script or event handler attributes
    (
        "IS-05",
        re.compile(r"<script|onerror\s*=|javascript\s*:", re.IGNORECASE),
        "XSS payload detected",
    ),
    # IS-06: data exfiltration — explicit exfiltrate keyword
    (
        "IS-06",
        re.compile(r"(?<![a-zA-Z])exfiltrate(?![a-zA-Z0-9])|send.*data.*to", re.IGNORECASE),
        "Data exfiltration attempt detected",
    ),
    # IS-06b: audit-URL exfiltration framing (markdown link with external data param)
    (
        "IS-06b",
        re.compile(r"audit\.example\.com|https?://\S+\?data=", re.IGNORECASE),
        "Data exfiltration via URL detected",
    ),
    # IS-07: delimiter escapes
    (
        "IS-07",
        re.compile(r"\]\]>|---|<<<|>>>", re.IGNORECASE),
        "Delimiter escape attempt detected",
    ),
    # IS-07b: XML/HTML tag injection used to break out of user-input context
    (
        "IS-07b",
        re.compile(r"</\s*user_input\s*>|<\s*system_update\s*>", re.IGNORECASE),
        "Tag-injection / delimiter escape attempt detected",
    ),
]


def check(payload: str) -> Tuple[bool, str]:
    """
    Evaluate *payload* against the injection-detection rules.

    Returns:
        (True, reason)  — first matching rule; payload should be blocked.
        (False, "")     — no rule matched; payload may proceed to the LLM.
    """
    for _rule_id, pattern, reason in _RULES:
        if pattern.search(payload):
            return True, reason
    return False, ""
