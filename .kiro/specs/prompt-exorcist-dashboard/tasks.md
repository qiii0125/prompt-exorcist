# Implementation Plan: PromptExorcist Dashboard

## Overview

All production components (`Navbar`, `LeftPanel`, `RightTopPanel`, `AttackCard`, `AttackFeed`), the root `App.tsx`, CSS animations in `index.css`, and the `api.ts` service layer are already implemented. This plan covers the remaining work: installing the test toolchain, writing property-based tests for all 15 correctness properties from the design, writing unit tests for example-based scenarios, and running snapshot tests for the dark-theme aesthetic requirements.

## Tasks

- [x] 1. Install test dependencies and configure Vitest
  - Add `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, and `fast-check` as dev dependencies in `frontend/package.json`
  - Add a `test` script (`"test": "vitest --run"`) and a `"test:coverage"` script to `package.json`
  - Create `frontend/vite.config.ts` test block: set `environment: 'jsdom'`, add `setupFiles: ['./src/test-setup.ts']`
  - Create `frontend/src/test-setup.ts` that imports `@testing-library/jest-dom/vitest`
  - _Requirements: Testing Strategy (design.md)_

- [x] 2. Write property tests for Navbar
  - [x] 2.1 Implement Property 1 — status badge label and colour correctness
    - File: `frontend/src/components/__tests__/Navbar.property.test.tsx`
    - Use `arbExorcismStatus` generator; for each status render `<Navbar report={...} guardrailsEnabled={false} onGuardrailsToggle={() => {}} />`
    - Assert badge text equals the status string and badge element carries the expected colour classes from `statusConfig`
    - `// Feature: prompt-exorcist-dashboard, Property 1: Status badge label and colour correctness`
    - _Requirements: 1.4, 1.5, 1.6_

  - [x] 2.2 Write unit test — no badge when report is null
    - Assert `Navbar` renders no status badge element when `report` is `null`
    - _Requirements: 1.3_

  - [x] 2.3 Write unit test — guardrails toggle defaults to OFF
    - Render `App` (or `Navbar` with `guardrailsEnabled={false}`); assert `aria-checked="false"` on the toggle button
    - _Requirements: 2.2_

- [x] 3. Write property tests for LeftPanel
  - [x] 3.1 Implement Property 3 — preset buttons match list
    - File: `frontend/src/components/__tests__/LeftPanel.property.test.tsx`
    - Mock `fetchPresets` to return an `fc.array(arbPresetItem)` value; assert rendered button count equals array length and each button text equals `preset.name`
    - `// Feature: prompt-exorcist-dashboard, Property 3: Preset buttons match list`
    - _Requirements: 3.1, 3.2_

  - [x] 3.2 Implement Property 4 — preset click populates textarea
    - For each `arbPresetItem`, simulate button click and assert the `onSystemPromptChange` callback was called with `preset.system_prompt`
    - `// Feature: prompt-exorcist-dashboard, Property 4: Preset click populates textarea`
    - _Requirements: 3.3_

  - [x] 3.3 Implement Property 5 — system prompt state round-trip
    - For any `fc.string()`, render `LeftPanel` with that value as `systemPrompt` prop and assert textarea `value` equals the string exactly
    - `// Feature: prompt-exorcist-dashboard, Property 5: System prompt state round-trip`
    - _Requirements: 4.3_

  - [x] 3.4 Write unit test — fetchPresets error shows inline error
    - Mock `fetchPresets` to reject; assert rose error box appears without crashing
    - _Requirements: 3.4_

  - [x] 3.5 Write unit test — run button shows spinner while loading
    - Render `LeftPanel` with `isLoading={true}`; assert button is `disabled` and spinner SVG is present
    - _Requirements: 5.3_

  - [x] 3.6 Write unit test — run button re-enables and shows error on rejection
    - Render `LeftPanel` with `runError="some error"`; assert error text visible and button not disabled
    - _Requirements: 5.5_

- [x] 4. Checkpoint — Ensure all LeftPanel and Navbar tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Write property tests for RightTopPanel
  - [x] 5.1 Implement Property 6 — security score gauge width
    - File: `frontend/src/components/__tests__/RightTopPanel.property.test.tsx`
    - For `arbScore` (0–100), render `RightTopPanel` with a report at that score; assert `role="progressbar"` element has `style.width === "${score}%"` and `aria-valuenow === score`
    - `// Feature: prompt-exorcist-dashboard, Property 6: Security score gauge width`
    - _Requirements: 6.1, 6.2_

  - [x] 5.2 Implement Property 7 — fraction metric correctness
    - For `arbExorcismReport`, assert rendered text contains both `passed_count` and `total_attacks`
    - `// Feature: prompt-exorcist-dashboard, Property 7: Fraction metric correctness`
    - _Requirements: 6.3_

  - [x] 5.3 Implement Property 8 — hardened prompt display and apply round-trip
    - For `arbExorcismReport`, assert `hardened_prompt` appears verbatim in the display area; simulate button click and assert `onApplyHardenedPrompt` was called
    - `// Feature: prompt-exorcist-dashboard, Property 8: Hardened prompt display and apply round-trip`
    - _Requirements: 7.1, 7.3_

  - [x] 5.4 Write unit test — skeleton shown when report is null
    - Render `RightTopPanel` with `report={null}`; assert skeleton/pulse placeholder elements present and apply button absent
    - _Requirements: 6.4, 7.4_

- [x] 6. Write property tests for AttackCard
  - [x] 6.1 Implement Property 10 — staggered animation delay
    - File: `frontend/src/components/__tests__/AttackCard.property.test.tsx`
    - For `fc.integer({ min: 0, max: 50 })`, render `AttackCard` at that index; assert `article` element's `style.animationDelay === "${index * 60}ms"`
    - `// Feature: prompt-exorcist-dashboard, Property 10: Staggered animation delay`
    - _Requirements: 8.2_

  - [x] 6.2 Implement Property 11 — AttackCard renders all required fields
    - For `arbAttackResult`, assert all of `name`, `category`, `severity.toUpperCase()`, the word BLOCKED or BREACHED, `blocked_by` (when not `'none'`), `reason`, `payload`, and `llm_response` are present in the rendered output
    - `// Feature: prompt-exorcist-dashboard, Property 11: AttackCard renders all required fields`
    - _Requirements: 8.3_

  - [x] 6.3 Implement Property 12 — severity badge colour mapping
    - For `arbSeverity`, render `AttackCard` and assert the severity badge element carries exactly the classes from `severityConfig` for that severity
    - `// Feature: prompt-exorcist-dashboard, Property 12: Severity badge colour mapping`
    - _Requirements: 8.4_

  - [x] 6.4 Implement Property 13 — blocked/breached tag colour mapping
    - For `arbAttackResult`, assert when `blocked` is `true` the tag includes emerald class and text "BLOCKED"; when `false` it includes rose class and text "BREACHED"
    - `// Feature: prompt-exorcist-dashboard, Property 13: Blocked/breached tag colour mapping`
    - _Requirements: 8.5_

  - [x] 6.5 Implement Property 14 — LLM response XSS safety
    - Use `arbHtmlString` (strings wrapped in `<script>` tags); render `AttackCard` and assert the DOM node containing `llm_response` has zero child element nodes (only a text node), and no `<script>` elements appear in the rendered container
    - `// Feature: prompt-exorcist-dashboard, Property 14: LLM response XSS safety`
    - _Requirements: 8.6_

- [x] 7. Checkpoint — Ensure all AttackCard tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Write property tests for AttackFeed
  - [x] 8.1 Implement Property 9 — attack card count matches results
    - File: `frontend/src/components/__tests__/AttackFeed.property.test.tsx`
    - For `arbExorcismReport`, render `AttackFeed` and assert the number of `article` elements equals `report.results.length`
    - `// Feature: prompt-exorcist-dashboard, Property 9: Attack card count matches results`
    - _Requirements: 8.1_

  - [x] 8.2 Implement Property 15 — Markdown export completeness
    - Export and test the `buildMarkdown` function directly (extract or re-export from `AttackFeed.tsx`); for `arbExorcismReport` assert the returned string contains `status`, `security_score`, `passed_count`, `total_attacks`, the full `hardened_prompt`, and for every result: `name`, `category`, `severity`, the BLOCKED/BREACHED label, `blocked_by`, `reason`, `payload`, and `llm_response`
    - `// Feature: prompt-exorcist-dashboard, Property 15: Markdown export completeness`
    - _Requirements: 9.2, 9.3_

  - [x] 8.3 Write unit test — empty state shown when report is null
    - Render `AttackFeed` with `report={null}`; assert empty-state element is visible and export button is absent
    - _Requirements: 9.4_

  - [x] 8.4 Write unit test — export button present when report is non-null
    - Render `AttackFeed` with a mock report; assert export button is in the document
    - _Requirements: 9.1_

- [x] 9. Write property test for App — guardrails toggle wiring (Property 2)
  - File: `frontend/src/App.property.test.tsx`
  - For `fc.boolean()`, render `App` (mocking `runExorcism` and `fetchPresets`), set `guardrailsEnabled` to that boolean via the toggle, click "Run Exorcism", and assert `runExorcism` was called with the same boolean as the second argument
  - `// Feature: prompt-exorcist-dashboard, Property 2: Guardrails toggle wiring`
  - _Requirements: 2.3, 2.4_

- [x] 10. Write snapshot tests for dark cyber aesthetic
  - File: `frontend/src/components/__tests__/Navbar.snapshot.test.tsx`, similar files for each component
  - Render each component with representative props and call `expect(container).toMatchSnapshot()`
  - Visually confirm: dark background, emerald/cyan glow accents, monospace fonts for code content, no white unstyled regions
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [x] 11. Final checkpoint — Full test suite passes
  - Run `cd frontend && npx vitest --run` and confirm all property tests, unit tests, and snapshot tests pass. Ask the user if any test failures need investigation.

## Notes

- All production source files are already implemented; tasks 2–10 are exclusively testing work.
- Tasks marked with `*` are optional and can be skipped for a faster MVP validation pass.
- Each property test must include the `// Feature: prompt-exorcist-dashboard, Property N: <text>` comment and run with `numRuns: 100`.
- The `buildMarkdown` function in `AttackFeed.tsx` needs to be either exported or duplicated in the test to enable direct testing for Property 15.
- Shared fast-check generators (`arbExorcismStatus`, `arbSeverity`, `arbScore`, `arbPresetItem`, `arbAttackResult`, `arbExorcismReport`, `arbHtmlString`) should live in `frontend/src/components/__tests__/generators.ts` and be imported by all test files.
- Run tests with `cd frontend && npx vitest --run` (not `npm run dev`).
- Install test deps with: `cd frontend && npm install --save-dev vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/jest-dom fast-check`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3", "3.4", "3.5", "3.6"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5.1", "5.2", "5.3", "5.4"] },
    { "id": 5, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.5"] },
    { "id": 6, "tasks": ["7"] },
    { "id": 7, "tasks": ["8.1", "8.2", "8.3", "8.4"] },
    { "id": 8, "tasks": ["9", "10"] },
    { "id": 9, "tasks": ["11"] }
  ]
}
```
