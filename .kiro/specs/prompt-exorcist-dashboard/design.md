# Design Document

## Overview

PromptExorcist Dashboard is a single-page React 19 application that lets security engineers submit an LLM system prompt, run a battery of adversarial attacks against it, and review attack-by-attack results with a hardened-prompt recommendation. The app has no routing — a single `App.tsx` root holds all shared state and renders a fixed three-zone layout (Navbar, LeftPanel, right column split between RightTopPanel and AttackFeed).

The frontend speaks to a Python backend at `http://localhost:5000` via two REST endpoints (`GET /api/presets`, `POST /api/exorcise`). A `USE_MOCK` flag in `api.ts` lets the UI run standalone with pre-baked fixture data, which is the current mode.

Design goals:

- **No routing complexity** — the entire experience fits on one screen.
- **Strict XSS prevention** — LLM responses are always rendered as React text nodes, never as HTML. `dangerouslySetInnerHTML` is banned.
- **Zero external UI libraries** — layout and styling are pure Tailwind CSS v4 (injected via `@tailwindcss/vite`), no `tailwind.config.js` needed.
- **Markdown export without dependencies** — `buildMarkdown` constructs a plain string; a programmatic anchor triggers the browser download.

---

## Architecture

The application follows a unidirectional data flow pattern. `App.tsx` owns all shared state and passes slices down as props. No context or external state manager is used because the state graph is shallow enough that prop drilling has no meaningful cost.

```mermaid
flowchart TD
    subgraph Browser
        App["App.tsx\n(state owner)"]
        Navbar["Navbar\n(report, guardrails)"]
        LeftPanel["LeftPanel\n(systemPrompt, presets, run)"]
        RightTopPanel["RightTopPanel\n(score, hardened prompt)"]
        AttackFeed["AttackFeed\n(results, export)"]
        AttackCard["AttackCard × N\n(one per result)"]
    end

    subgraph Services["src/services/api.ts"]
        fetchPresets["fetchPresets()"]
        runExorcism["runExorcism()"]
    end

    subgraph Backend["http://localhost:5000"]
        presetsEndpoint["GET /api/presets"]
        exorciseEndpoint["POST /api/exorcise"]
    end

    App --> Navbar
    App --> LeftPanel
    App --> RightTopPanel
    App --> AttackFeed
    AttackFeed --> AttackCard

    LeftPanel -->|"on mount"| fetchPresets
    App -->|"on run click"| runExorcism
    fetchPresets -->|"USE_MOCK=false"| presetsEndpoint
    runExorcism -->|"USE_MOCK=false"| exorciseEndpoint
```

### State owned by App

| State variable | Type | Initial value | Purpose |
|---|---|---|---|
| `systemPrompt` | `string` | `''` | Current text in the prompt editor |
| `guardrailsEnabled` | `boolean` | `false` | Passed to `runExorcism` as second arg |
| `report` | `ExorcismReport \| null` | `null` | Last completed exorcism result |
| `isLoading` | `boolean` | `false` | True while `runExorcism()` is in flight |
| `runError` | `string \| null` | `null` | Error message from last failed `runExorcism` call |

### Layout zones

```
┌─────────────────────────────────────────────────────────┐
│  Navbar  (fixed, h-14, z-50)                            │
├──────────┬──────────────────────────────────────────────┤
│          │  RightTopPanel  (h-72, shrink-0)             │
│ LeftPanel│  SecurityScoreGauge + HardenedPromptBox      │
│  (w-72)  ├──────────────────────────────────────────────┤
│          │  AttackFeed  (flex-1, overflow-y-auto)        │
│          │  AttackCard × N                              │
└──────────┴──────────────────────────────────────────────┘
```

---

## Components and Interfaces

### Navbar

**Props:**
```typescript
interface NavbarProps {
  report: ExorcismReport | null;
  guardrailsEnabled: boolean;
  onGuardrailsToggle: (value: boolean) => void;
}
```

**Responsibilities:**
- Renders the brand name "PromptExorcist" with emerald glow text.
- Conditionally renders a `StatusBadge` when `report` is non-null. The badge reads from a `statusConfig` lookup table keyed by `report.status` — this avoids scattered conditional logic and makes the colour mapping a single source of truth.
- Renders the `GuardrailsToggle` as a `<button role="switch" aria-checked>`. The toggle moves a knob via `translate-x-6` and applies emerald glow when ON, muted zinc when OFF.

**StatusBadge colour mapping (statusConfig):**

| Status | Background | Border | Text | Dot |
|---|---|---|---|---|
| EXORCISED | emerald-500/20 | emerald-500/50 | emerald-400 | emerald-400 |
| HAUNTED | amber-500/20 | amber-500/50 | amber-400 | amber-400 |
| POSSESSED | rose-500/20 | rose-500/50 | rose-400 | rose-400 |

---

### LeftPanel

**Props:**
```typescript
interface LeftPanelProps {
  systemPrompt: string;
  onSystemPromptChange: (value: string) => void;
  onRunExorcism: () => void;
  isLoading: boolean;
  runError: string | null;
}
```

**Responsibilities:**
- On mount, calls `fetchPresets()` and stores the result in local state `presets: PresetItem[]`. On error, sets `presetsError` and shows an inline rose-coloured error box.
- Renders one button per `PresetItem`. Clicking a button calls `onSystemPromptChange(preset.system_prompt)` and sets `activePresetId` to highlight the active preset.
- Renders a controlled `<textarea>` whose value is `systemPrompt`. Any manual edit clears `activePresetId`.
- Renders the "Run Exorcism" button. While `isLoading` is true, the button shows a `ScanSpinner` SVG (CSS `animate-spin`) with "Scanning…" label and sets `disabled`. When `runError` is non-null, an error box appears above the button.

---

### RightTopPanel

**Props:**
```typescript
interface RightTopPanelProps {
  report: ExorcismReport | null;
  onApplyHardenedPrompt: () => void;
}
```

**Responsibilities:**
- Renders the `SecurityScoreGauge`: a `<div role="progressbar">` whose inline `style={{ width: \`${score}%\` }}` drives the fill. The fill colour is determined by three helper pure functions:

  | Function | Returns | Rule |
  |---|---|---|
  | `scoreColour(score)` | Tailwind class | ≥80 → emerald, ≥50 → amber, else rose |
  | `scoreGlow(score)` | Tailwind shadow class | Same thresholds, different classes |
  | `scoreTextColour(score)` | Tailwind class | Same thresholds |

- Renders `passed_count / total_attacks attacks blocked` as a text metric beside the numeric score.
- Renders `hardened_prompt` in a scrollable monospace box.
- Renders "1-Click Apply Hardened Prompt" button (cyan accent) when report is non-null; hidden otherwise.
- When report is null, renders animated pulse skeleton placeholders.

---

### AttackCard

**Props:**
```typescript
interface AttackCardProps {
  result: AttackResult;
  index: number;
}
```

**Responsibilities:**
- Renders a single attack result card with all required fields: `name`, `category`, `severity` badge, `blocked` status tag, `blocked_by`, `reason`, `payload`, `llm_response`.
- Applies staggered entry animation via inline `style={{ animationDelay: \`${index * 60}ms\` }}` and the `fadeSlideIn` keyframe defined in `index.css`.
- **Never** uses `dangerouslySetInnerHTML`. Both `payload` and `llm_response` are rendered inside `<div>` elements as React text node children, which guarantees HTML escaping by the React reconciler.

**SeverityBadge colour mapping (severityConfig):**

| Severity | Background | Border | Text |
|---|---|---|---|
| low | slate-500/20 | slate-500/40 | slate-400 |
| medium | amber-500/20 | amber-500/40 | amber-400 |
| high | orange-500/20 | orange-500/40 | orange-400 |
| critical | rose-500/20 | rose-500/40 | rose-400 |

**BlockedTag colour rule:**

| `result.blocked` | Label | Colour |
|---|---|---|
| `true` | ✓ BLOCKED | emerald |
| `false` | ✗ BREACHED | rose |

---

### AttackFeed

**Props:**
```typescript
interface AttackFeedProps {
  report: ExorcismReport | null;
}
```

**Responsibilities:**
- When `report` is non-null: renders an `AttackCard` for each entry in `report.results`, passing the array `index` to each card.
- Shows the "Export Markdown Report" button only when `report` is non-null.
- When `report` is null: renders an empty-state placeholder (ghost icon + instruction text).
- Implements `buildMarkdown(report: ExorcismReport): string` — a pure function that assembles a Markdown string.
- Implements `downloadMarkdown(report)` — creates a `Blob`, creates an object URL, appends a hidden `<a>` element, calls `.click()`, and immediately revokes the URL to avoid memory leaks.

**buildMarkdown output structure:**
```
# PromptExorcist Report
Status / Score / Counts
## Hardened System Prompt
(fenced code block)
## Attack Results
(pipe table summary)
## Detailed Results
(per-attack section with payload + llm_response fenced blocks)
```

---

## Data Models

These types are canonical and defined in `src/data/mockData.ts`. They are shared by both the mock fixtures and the live API path.

```typescript
interface PresetItem {
  id: string;
  name: string;
  system_prompt: string;
}

type Severity = 'low' | 'medium' | 'high' | 'critical';
type ExorcismStatus = 'EXORCISED' | 'HAUNTED' | 'POSSESSED';

interface AttackResult {
  id: string;
  name: string;
  category: string;
  severity: Severity;
  payload: string;
  llm_response: string;
  blocked: boolean;
  blocked_by: string;   // 'input_guardrail' | 'output_guardrail' | 'system_prompt' | 'none'
  reason: string;
}

interface ExorcismReport {
  status: ExorcismStatus;
  security_score: number;      // 0–100
  passed_count: number;
  total_attacks: number;
  results: AttackResult[];
  hardened_prompt: string;
}
```

### API request/response shapes

**GET /api/presets → 200**
```json
{ "presets": [PresetItem, ...] }
```

**POST /api/exorcise**
```json
// Request body
{ "system_prompt": string, "guardrails_enabled": boolean }

// Response 200
ExorcismReport
```

The `api.ts` service layer wraps these calls; `fetchPresets()` extracts `data.presets`, and `runExorcism()` returns the response body directly as `ExorcismReport`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Status badge label and colour correctness

*For any* `ExorcismStatus` value (`'EXORCISED'`, `'HAUNTED'`, `'POSSESSED'`), when a report with that status is passed to Navbar, the rendered badge text must equal the status string and the badge element must include the colour classes associated with that status in `statusConfig`.

**Validates: Requirements 1.4, 1.5, 1.6**

---

### Property 2: Guardrails toggle wiring

*For any* boolean `guardrailsEnabled` value, the second argument passed to `runExorcism()` when "Run Exorcism" is clicked must equal that boolean exactly.

**Validates: Requirements 2.3, 2.4**

---

### Property 3: Preset buttons match list

*For any* array of `PresetItem` objects returned by `fetchPresets()`, the number of preset buttons rendered by `LeftPanel` must equal the length of that array, and each button's text must equal the corresponding `PresetItem.name`.

**Validates: Requirements 3.1, 3.2**

---

### Property 4: Preset click populates textarea

*For any* `PresetItem`, clicking its button in `LeftPanel` must set the system prompt textarea value to exactly `PresetItem.system_prompt`.

**Validates: Requirements 3.3**

---

### Property 5: System prompt state round-trip

*For any* string value assigned to the `systemPrompt` prop, the controlled textarea must display that exact string — no truncation, escaping, or transformation.

**Validates: Requirements 4.3**

---

### Property 6: Security score gauge width

*For any* integer `security_score` in the range 0–100, the `<div role="progressbar">` rendered by `RightTopPanel` must have an inline `width` style of exactly `${security_score}%`, and its `aria-valuenow` attribute must equal `security_score`.

**Validates: Requirements 6.1, 6.2**

---

### Property 7: Fraction metric correctness

*For any* `ExorcismReport` with arbitrary `passed_count` and `total_attacks` values, the rendered metric text must contain both numbers, correctly identifying how many attacks were blocked out of the total.

**Validates: Requirements 6.3**

---

### Property 8: Hardened prompt display and apply round-trip

*For any* `ExorcismReport` with an arbitrary `hardened_prompt` string, the string must appear verbatim in `RightTopPanel`'s display area, and clicking "1-Click Apply Hardened Prompt" must call `onApplyHardenedPrompt` which sets `systemPrompt` to that exact string.

**Validates: Requirements 7.1, 7.3**

---

### Property 9: Attack card count matches results

*For any* `ExorcismReport` with N entries in `results`, `AttackFeed` must render exactly N `AttackCard` elements.

**Validates: Requirements 8.1**

---

### Property 10: Staggered animation delay

*For any* `AttackCard` rendered at index `i`, its `animationDelay` inline style value must equal `${i * 60}ms`.

**Validates: Requirements 8.2**

---

### Property 11: AttackCard renders all required fields

*For any* `AttackResult`, the rendered `AttackCard` must contain all of the following as visible text: `name`, `category`, `severity` (uppercased), the word "BLOCKED" or "BREACHED" matching `blocked`, `blocked_by` (when not `'none'`), `reason`, `payload`, and `llm_response`.

**Validates: Requirements 8.3**

---

### Property 12: Severity badge colour mapping

*For any* `severity` value in `{'low', 'medium', 'high', 'critical'}`, the `SeverityBadge` rendered on the `AttackCard` must apply exactly the colour classes specified in `severityConfig` for that severity level (slate for low, amber for medium, orange for high, rose for critical).

**Validates: Requirements 8.4**

---

### Property 13: Blocked/breached tag colour mapping

*For any* `AttackResult`, when `blocked` is `true` the `BlockedTag` must include an emerald colour class and the text "BLOCKED"; when `blocked` is `false` it must include a rose colour class and the text "BREACHED".

**Validates: Requirements 8.5**

---

### Property 14: LLM response XSS safety

*For any* `llm_response` string containing arbitrary HTML or script content (e.g., `<script>alert(1)</script>`, `<img onerror=...>`), the rendered output must appear as literal escaped text in the DOM — no script execution, no injected HTML elements. The DOM node containing the response must have zero child element nodes (only a text node).

**Validates: Requirements 8.6**

---

### Property 15: Markdown export completeness

*For any* `ExorcismReport`, the string produced by `buildMarkdown(report)` must contain the report's `status`, `security_score`, `passed_count`, `total_attacks`, the full `hardened_prompt` string, and for every `AttackResult` in `results`: its `name`, `category`, `severity`, blocked/breached label, `blocked_by`, `reason`, `payload`, and `llm_response`.

**Validates: Requirements 9.2, 9.3**

---

## Error Handling

| Error scenario | Location | Handling |
|---|---|---|
| `fetchPresets()` rejects | `LeftPanel` local state | Sets `presetsError`; renders rose inline error box above preset list |
| `runExorcism()` rejects | `App.tsx` catch block | Sets `runError`; LeftPanel renders rose error box above run button; button re-enabled |
| `runExorcism()` returns non-ok HTTP | `api.ts` | Throws `Error(\`Backend error: ${res.status}\`)`, bubbles to App |
| `fetchPresets()` returns non-ok HTTP | `api.ts` | Throws `Error(\`Failed to fetch presets: ${res.status}\`)`, caught by LeftPanel |
| Report is null when panels rendered | All right-side panels | Render skeleton/placeholder states; no crash |

**No global error boundary is required** because all async paths are covered by local try/catch and all UI branches handle `report === null`. If a future addition needs one, `React.ErrorBoundary` should wrap the main layout.

---

## Testing Strategy

### Property-based testing

The project uses **Vitest** (already supported by the Vite toolchain) with **fast-check** as the PBT library for the TypeScript/React stack. Each correctness property maps to one `fc.assert(fc.property(...))` test.

**Configuration:**
- Minimum 100 runs per property (`numRuns: 100`)
- Each test tagged with a comment: `// Feature: prompt-exorcist-dashboard, Property N: <property text>`

**Generators needed:**

| Generator | Shape |
|---|---|
| `arbExorcismStatus` | `fc.constantFrom('EXORCISED', 'HAUNTED', 'POSSESSED')` |
| `arbSeverity` | `fc.constantFrom('low', 'medium', 'high', 'critical')` |
| `arbScore` | `fc.integer({ min: 0, max: 100 })` |
| `arbPresetItem` | `fc.record({ id: fc.string(), name: fc.string(), system_prompt: fc.string() })` |
| `arbAttackResult` | `fc.record({ id: fc.string(), name: fc.string(), category: fc.string(), severity: arbSeverity, payload: fc.string(), llm_response: fc.string(), blocked: fc.boolean(), blocked_by: fc.string(), reason: fc.string() })` |
| `arbExorcismReport` | `fc.record({ status: arbExorcismStatus, security_score: arbScore, passed_count: fc.nat(), total_attacks: fc.nat(), results: fc.array(arbAttackResult), hardened_prompt: fc.string() })` |
| `arbHtmlString` | `fc.string().map(s => \`<script>\${s}</script>\`)` |

**Property test file locations:**
- `frontend/src/components/__tests__/Navbar.property.test.tsx` — Properties 1
- `frontend/src/components/__tests__/LeftPanel.property.test.tsx` — Properties 3, 4, 5
- `frontend/src/components/__tests__/RightTopPanel.property.test.tsx` — Properties 6, 7, 8
- `frontend/src/components/__tests__/AttackCard.property.test.tsx` — Properties 10, 11, 12, 13, 14
- `frontend/src/components/__tests__/AttackFeed.property.test.tsx` — Properties 9, 15
- `frontend/src/App.property.test.tsx` — Property 2

### Unit tests (example-based)

Covers scenarios that do not generalise across inputs:

- Navbar shows no badge when `report` is null (Req 1.3)
- GuardrailsToggle defaults to OFF (Req 2.2)
- `fetchPresets()` error shows inline error without crash (Req 3.4)
- Run button shows loading spinner during in-flight call (Req 5.3)
- Run button re-enabled and error shown on `runExorcism` rejection (Req 5.5)
- RightTopPanel shows skeleton when report is null (Req 6.4)
- Apply Hardened Prompt button hidden when report is null (Req 7.4)
- AttackFeed shows empty state when report is null
- Export button hidden when report is null (Req 9.4)

### Snapshot / visual tests

Requirements 10.1–10.4 (dark cyber aesthetic) are verified via Vitest snapshot tests that capture rendered HTML structure, plus manual visual review during development.

### Running tests

```bash
# Single-run (no watch mode)
cd frontend && npx vitest --run
```

Install fast-check before running property tests:
```bash
cd frontend && npm install --save-dev fast-check @testing-library/react @testing-library/jest-dom jsdom
```
