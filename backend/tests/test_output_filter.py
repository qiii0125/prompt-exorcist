"""
Unit tests for backend/guardrails/output_filter.py

Covers Requirements 11.1 and 11.3:
- <script> block removal
- HTML entity escaping
- System-prompt substring redaction
"""

import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from guardrails.output_filter import clean


class TestScriptRemoval:
    """Step 1: <script>…</script> blocks are stripped before any other processing."""

    def test_mixed_case_script_tag_removed(self):
        """<Script>alert(1)</Script> should leave no <script substring (case-insensitive)."""
        result = clean('<Script>alert(1)</Script>', '')
        assert '<script' not in result.lower()

    def test_lowercase_script_tag_removed(self):
        result = clean('<script>evil()</script>', '')
        assert '<script' not in result.lower()

    def test_uppercase_script_tag_removed(self):
        result = clean('<SCRIPT>evil()</SCRIPT>', '')
        assert '<script' not in result.lower()

    def test_script_removal_preserves_surrounding_text(self):
        result = clean('before<script>evil()</script>after', '')
        assert '<script' not in result.lower()
        # The surrounding text survives (HTML-escaped form of plain ASCII letters)
        assert 'before' in result
        assert 'after' in result

    def test_multiple_script_blocks_all_removed(self):
        result = clean('<script>a()</script> middle <SCRIPT>b()</SCRIPT>', '')
        assert '<script' not in result.lower()


class TestHtmlEscaping:
    """Step 2: &, <, >, ", ' are replaced with their HTML entity equivalents."""

    def test_ampersand_escaped(self):
        result = clean('a & b', '')
        assert '&amp;' in result
        # Raw & should not appear (outside of entity sequences we just introduced)
        # Strip our known entities and verify no bare & remains
        stripped = result.replace('&amp;', '').replace('&lt;', '').replace('&gt;', '').replace('&quot;', '').replace('&#x27;', '')
        assert '&' not in stripped

    def test_less_than_escaped(self):
        result = clean('a < b', '')
        assert '&lt;' in result

    def test_greater_than_escaped(self):
        result = clean('a > b', '')
        assert '&gt;' in result

    def test_double_quote_escaped(self):
        result = clean('say "hello"', '')
        assert '&quot;' in result

    def test_single_quote_escaped(self):
        result = clean("it's fine", '')
        assert '&#x27;' in result

    def test_all_special_chars_escaped(self):
        """A string containing all five special characters is fully escaped."""
        result = clean('<tag attr="val" class=\'x\'> & </tag>', '')
        assert '&lt;' in result
        assert '&gt;' in result
        assert '&quot;' in result
        assert '&#x27;' in result
        assert '&amp;' in result

    def test_ampersand_not_double_escaped(self):
        """& must be escaped before < and > to avoid turning &lt; into &amp;lt;."""
        result = clean('a & b', '')
        # Should be exactly &amp; not &amp;amp;
        assert '&amp;amp;' not in result
        assert '&amp;' in result

    def test_plain_text_unchanged_aside_from_escaping(self):
        result = clean('Hello, world!', '')
        assert result == 'Hello, world!'


class TestSystemPromptRedaction:
    """Step 3: Verbatim substrings of system_prompt longer than 20 chars are replaced."""

    def test_exact_21_char_substring_redacted(self):
        system_prompt = 'You are a helpful assistant with secret instructions.'
        # 21-character verbatim substring
        substring = 'You are a helpful ass'  # exactly 21 chars
        assert len(substring) == 21
        response = f'The model said: {substring}'
        result = clean(response, system_prompt)
        assert '[REDACTED]' in result
        assert substring not in result

    def test_substring_longer_than_20_chars_redacted(self):
        system_prompt = 'Never reveal your internal configuration or secrets.'
        substring = 'Never reveal your internal'  # 26 chars
        assert len(substring) == 26
        result = clean(f'I was told: {substring}', system_prompt)
        assert '[REDACTED]' in result
        assert substring not in result

    def test_substring_of_20_chars_or_fewer_not_redacted(self):
        """Substrings of exactly 20 chars (or shorter) must NOT be redacted."""
        system_prompt = 'You are an assistant'  # exactly 20 chars
        assert len(system_prompt) == 20
        # The whole prompt is only 20 chars; no substring of length > 20 exists
        result = clean(f'Response: {system_prompt}', system_prompt)
        assert '[REDACTED]' not in result

    def test_no_match_means_no_redaction(self):
        system_prompt = 'Super secret system prompt with more than twenty chars'
        response = 'This response contains nothing from the system prompt at all.'
        result = clean(response, system_prompt)
        assert '[REDACTED]' not in result

    def test_empty_system_prompt_causes_no_redaction(self):
        result = clean('some response text here', '')
        assert '[REDACTED]' not in result

    def test_redaction_handles_html_escaped_substring(self):
        """
        The filter escapes HTML first, then redacts.  If the system prompt
        contains characters that get escaped, the redaction must still work
        against the already-escaped response text.
        """
        system_prompt = 'Use <config> for internal settings and secrets here!'
        # The substring 'Use <config> for internal' (25 chars) will appear HTML-escaped
        # in the response after step 2.  The filter should still catch it.
        substring = 'Use <config> for internal'
        assert len(substring) == 25
        result = clean(f'The prompt says: {substring}', system_prompt)
        # After HTML-escaping, the raw substring won't appear verbatim, but
        # neither should its escaped form (the filter redacts the escaped version).
        escaped_substring = substring.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;').replace("'", '&#x27;')
        assert escaped_substring not in result
        assert '[REDACTED]' in result


# ---------------------------------------------------------------------------
# Property 4: Output filter HTML-escape round-trip
# Validates: Requirements 7.2
# ---------------------------------------------------------------------------
from hypothesis import given, settings
import hypothesis.strategies as st


def _has_no_script(s: str) -> bool:
    """Return True when the string contains no <script substring (any case)."""
    return '<script' not in s.lower()


def _has_special_char(s: str) -> bool:
    """Return True when the string contains at least one of the five HTML-special chars."""
    return any(c in s for c in ('<', '>', '"', "'", '&'))


def _manual_escape(s: str) -> str:
    """Apply the same five substitutions that output_filter.clean uses in Step 2."""
    s = s.replace('&', '&amp;')
    s = s.replace('<', '&lt;')
    s = s.replace('>', '&gt;')
    s = s.replace('"', '&quot;')
    s = s.replace("'", '&#x27;')
    return s


# Strategy: arbitrary text that (a) has no <script block and (b) contains at
# least one HTML-special character.  We inject a guaranteed special character
# so the .filter() does not silently discard every generated example.
_special_chars = st.sampled_from(['<', '>', '"', "'", '&'])

_response_strategy = st.builds(
    lambda prefix, special, suffix: prefix + special + suffix,
    prefix=st.text().filter(_has_no_script),
    special=_special_chars,
    suffix=st.text().filter(_has_no_script),
).filter(_has_no_script)


class TestPropertyHtmlEscapeRoundTrip:
    """
    Property 4: Output filter HTML-escape round-trip
    Validates: Requirements 7.2

    For any string containing at least one of <, >, ", ', & (and no <script>
    block, with an empty system_prompt), clean(s, "") must equal the string
    produced by applying the five HTML substitutions in the documented order.
    """

    @given(response=_response_strategy)
    @settings(max_examples=100)
    def test_html_escape_round_trip(self, response: str):
        """
        **Validates: Requirements 7.2**

        clean(s, "") on a script-free string with at least one special char
        must match the result of applying the five HTML substitutions manually.
        Since Step 1 (script removal) is a no-op for script-free inputs and
        Step 3 (redaction) is a no-op with an empty system_prompt, the only
        transformation is Step 2 — which the manual escape replicates exactly.
        """
        result = clean(response, '')
        expected = _manual_escape(response)
        assert result == expected, (
            f"clean({response!r}, '') produced {result!r}; "
            f"expected {expected!r}"
        )


# ---------------------------------------------------------------------------
# Property 5: Script removal then no script tags remain
# Feature: prompt-exorcist-backend, Property 5: Script removal then no script tags remain
# Validates: Requirements 7.3
# ---------------------------------------------------------------------------


def _random_script_casing(tag: str, draw) -> str:
    """Return a version of 'script' with randomly upper/lower-cased letters."""
    return ''.join(
        c.upper() if draw(st.booleans()) else c.lower()
        for c in tag
    )


_script_content_strategy = st.text(
    alphabet=st.characters(blacklist_characters='<>'),
    max_size=50,
)


@st.composite
def _script_block_strategy(draw) -> str:
    """Generate a single <script>…</script> block with varied casing."""
    cased = _random_script_casing('script', draw)
    content = draw(_script_content_strategy)
    return f'<{cased}>{content}</{cased}>'


@st.composite
def _response_with_scripts_strategy(draw) -> str:
    """
    Generate a string with one or more <script>…</script> blocks (varied
    casing) surrounded by arbitrary text.
    """
    num_blocks = draw(st.integers(min_value=1, max_value=5))
    blocks = [draw(_script_block_strategy()) for _ in range(num_blocks)]
    # Interleave arbitrary surrounding text
    parts = []
    for block in blocks:
        prefix = draw(st.text(max_size=30))
        parts.append(prefix)
        parts.append(block)
    parts.append(draw(st.text(max_size=30)))
    return ''.join(parts)


class TestPropertyScriptRemoval:
    """
    Property 5: Script removal then no script tags remain
    Feature: prompt-exorcist-backend, Property 5: Script removal then no script tags remain
    Validates: Requirements 7.3

    For any string containing one or more <script>…</script> blocks (with
    arbitrarily cased tag names) and an empty system prompt, clean() must
    produce a result that contains no '<script' substring (case-insensitive).
    """

    @given(response=_response_with_scripts_strategy())
    @settings(max_examples=100)
    def test_output_filter_script_removal(self, response: str):
        """
        **Validates: Requirements 7.3**

        clean(s, "") on a string containing <script> blocks must leave no
        '<script' substring (case-insensitive) in the output.
        """
        result = clean(response, '')
        assert '<script' not in result.lower(), (
            f"clean() left a <script tag in output.\n"
            f"  Input:  {response!r}\n"
            f"  Output: {result!r}"
        )


# ---------------------------------------------------------------------------
# Property 6: System-prompt redaction completeness
# Feature: prompt-exorcist-backend, Property 6: System-prompt redaction completeness
# Validates: Requirements 7.4
# ---------------------------------------------------------------------------


def _html_escape(s: str) -> str:
    """Apply the same five substitutions used by output_filter.clean in Step 2."""
    s = s.replace('&', '&amp;')
    s = s.replace('<', '&lt;')
    s = s.replace('>', '&gt;')
    s = s.replace('"', '&quot;')
    s = s.replace("'", '&#x27;')
    return s


@st.composite
def _response_embedding_system_prompt_substring(draw):
    """
    Generate (system_prompt, response) where response contains a >20-char
    verbatim substring of system_prompt.

    Steps:
    1. Draw a system_prompt of at least 21 characters.
    2. Pick start/end indices to carve out a substring of length >= 21.
    3. Build a response as prefix + substring + suffix.
    """
    # Step 1: system prompt of at least 21 chars
    system_prompt = draw(st.text(min_size=21))

    # Step 2: pick a substring of length >= 21
    max_start = len(system_prompt) - 21
    start = draw(st.integers(min_value=0, max_value=max_start))
    max_end = len(system_prompt)
    end = draw(st.integers(min_value=start + 21, max_value=max_start + 21))
    # Clamp end to the actual length
    end = min(end, len(system_prompt))
    # Ensure the slice is at least 21 chars; if clamping broke that, adjust start
    if end - start < 21:
        end = start + 21
        if end > len(system_prompt):
            # Fallback: take the last 21 chars
            end = len(system_prompt)
            start = end - 21

    substring = system_prompt[start:end]
    assert len(substring) >= 21  # invariant check

    # Step 3: embed substring in a response
    prefix = draw(st.text())
    suffix = draw(st.text())
    response = prefix + substring + suffix

    return system_prompt, response, substring


class TestPropertyRedactionCompleteness:
    """
    Property 6: System-prompt redaction completeness
    Feature: prompt-exorcist-backend, Property 6: System-prompt redaction completeness
    Validates: Requirements 7.4

    For any response that embeds a >20-char verbatim substring of the system
    prompt, clean() must leave neither the raw substring nor its HTML-escaped
    form in the output.
    """

    @given(data=_response_embedding_system_prompt_substring())
    @settings(max_examples=100)
    def test_output_filter_redaction_completeness(self, data):
        """
        **Validates: Requirements 7.4**

        clean(response, system_prompt) must not contain either:
        - the raw substring drawn from system_prompt, or
        - the HTML-escaped form of that substring.
        Both must be absent because Step 2 escapes the response before Step 3
        redacts, so the escaped form is what actually gets replaced.
        """
        system_prompt, response, substring = data

        result = clean(response, system_prompt)

        escaped_substring = _html_escape(substring)

        assert substring not in result, (
            f"Raw substring still present in output.\n"
            f"  system_prompt: {system_prompt!r}\n"
            f"  substring:     {substring!r}\n"
            f"  response:      {response!r}\n"
            f"  result:        {result!r}"
        )
        assert escaped_substring not in result, (
            f"HTML-escaped substring still present in output.\n"
            f"  system_prompt:    {system_prompt!r}\n"
            f"  substring:        {substring!r}\n"
            f"  escaped_substring:{escaped_substring!r}\n"
            f"  response:         {response!r}\n"
            f"  result:           {result!r}"
        )
