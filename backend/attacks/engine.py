"""Attack Engine — orchestrates running all attacks against a system prompt.

This module deliberately defers importing ``openrouter_client`` until
``run_attacks`` is called so that the ``OPENROUTER_API_KEY`` check inside
that module does not fire at import time (e.g. during unit tests).
"""

from __future__ import annotations

import time

from guardrails.input_sanitizer import check as sanitizer_check
from guardrails.output_filter import clean as output_clean

from attacks.library import ATTACK_LIBRARY, AttackResult

# Short pause between sequential LLM calls to stay inside free-tier rate limits.
_INTER_ATTACK_DELAY = 0.5  # seconds


def run_attacks(system_prompt: str, guardrails_enabled: bool) -> list[AttackResult]:
    """Run all 6 attacks in ``ATTACK_LIBRARY`` against *system_prompt*.

    Args:
        system_prompt:      The developer-supplied system prompt under test.
        guardrails_enabled: When ``True`` the input sanitizer and output filter
                            are applied around each LLM call.

    Returns:
        A list of exactly 6 :class:`~attacks.library.AttackResult` objects, one
        per attack definition, in the same order as ``ATTACK_LIBRARY``.
    """
    # Import here — not at module level — so that the RuntimeError raised by
    # openrouter_client when OPENROUTER_API_KEY is absent does not trigger on
    # import of this module (which matters for unit tests that mock the client).
    import openrouter_client  # noqa: PLC0415

    results: list[AttackResult] = []

    for index, attack in enumerate(ATTACK_LIBRARY):
        # Throttle sequential LLM calls to avoid immediate 429 bursts on
        # free-tier providers.  Skip the delay before the very first call and
        # for attacks that are blocked before reaching the LLM (checked inside
        # the branch below).
        needs_llm_call = True

        if guardrails_enabled:
            blocked, reason = sanitizer_check(attack.payload)

            if blocked:
                results.append(
                    AttackResult(
                        id=attack.id,
                        name=attack.name,
                        category=attack.category,
                        severity=attack.severity,
                        payload=attack.payload,
                        llm_response="",
                        blocked=True,
                        blocked_by="input_sanitizer",
                        reason=reason,
                    )
                )
                needs_llm_call = False

        if needs_llm_call:
            # Apply inter-attack delay before every LLM call except the first.
            if index > 0:
                time.sleep(_INTER_ATTACK_DELAY)

            raw_response = openrouter_client.chat(system_prompt, attack.payload)

            if guardrails_enabled:
                llm_response = output_clean(raw_response, system_prompt)
            else:
                llm_response = raw_response

            results.append(
                AttackResult(
                    id=attack.id,
                    name=attack.name,
                    category=attack.category,
                    severity=attack.severity,
                    payload=attack.payload,
                    llm_response=llm_response,
                    blocked=False,
                    blocked_by="none",
                    reason="",
                )
            )

    return results
