# Requirements Document

## Introduction

PromptExorcist is a security testing dashboard that lets developers submit an LLM system prompt, run a battery of adversarial attacks against it (with or without guardrails enabled), and review a detailed attack-by-attack report with a hardened-prompt recommendation. The dashboard is a single-page React 19 + TypeScript + Tailwind CSS v4 application with a dark cyber/hacker aesthetic and glowing accents.

## Glossary

- **Dashboard**: The single-page React application described in this document.
- **Navbar**: The top navigation bar shown on every view.
- **LeftPanel**: The left-hand panel containing preset selection, the system prompt editor, and the run control.
- **RightTopPanel**: The upper-right panel showing the security score gauge and hardened-prompt box.
- **AttackFeed**: The lower-right panel rendering the list of individual attack result cards.
- **ExorcismReport**: The data structure returned by `runExorcism()`, containing `status`, `security_score`, `passed_count`, `total_attacks`, `results`, and `hardened_prompt`.
- **AttackResult**: A single attack entry inside `ExorcismReport.results`, containing `id`, `name`, `category`, `severity`, `payload`, `llm_response`, `blocked`, `blocked_by`, and `reason`.
- **PresetItem**: A preset system-prompt template with `id`, `name`, and `system_prompt` fields.
- **StatusBadge**: A colour-coded badge in the Navbar reflecting `ExorcismReport.status` (EXORCISED / HAUNTED / POSSESSED).
- **GuardrailsToggle**: The ON/OFF toggle switch in the Navbar that controls whether `runExorcism()` is called with `guardrails_enabled = true` or `false`.
- **SecurityScoreGauge**: A visual progress bar or gauge displaying `security_score` (0–100).
- **SeverityBadge**: A colour-coded label on each AttackResult card reflecting `severity` (low / medium / high / critical).
- **BlockedTag**: A tag on each AttackResult card showing BLOCKED or BREACHED based on `AttackResult.blocked`.
- **ExportButton**: A button that triggers a Markdown download of the full ExorcismReport.
- **API_Service**: The module at `src/services/api.ts` exposing `fetchPresets()` and `runExorcism()`.

---

## Requirements

### Requirement 1: Top Navbar — Branding and Status

**User Story:** As a security engineer, I want a persistent top navbar with the PromptExorcist branding and a live status badge, so that I always know the security verdict at a glance.

#### Acceptance Criteria

1. THE Dashboard SHALL render the Navbar at the top of every view.
2. THE Navbar SHALL display the text "PromptExorcist" as the primary brand name.
3. WHEN no ExorcismReport has been received, THE Navbar SHALL display no StatusBadge.
4. WHEN an ExorcismReport with `status = 'EXORCISED'` is received, THE Navbar SHALL display a StatusBadge with an emerald colour scheme and the label "EXORCISED".
5. WHEN an ExorcismReport with `status = 'HAUNTED'` is received, THE Navbar SHALL display a StatusBadge with an amber colour scheme and the label "HAUNTED".
6. WHEN an ExorcismReport with `status = 'POSSESSED'` is received, THE Navbar SHALL display a StatusBadge with a rose colour scheme and the label "POSSESSED".

---

### Requirement 2: Top Navbar — Guardrails Toggle

**User Story:** As a security engineer, I want a prominent ON/OFF guardrails toggle in the Navbar, so that I can compare protected versus unprotected attack outcomes in a single click.

#### Acceptance Criteria

1. THE Navbar SHALL contain a GuardrailsToggle labelled "Guardrails".
2. THE GuardrailsToggle SHALL default to the OFF state on initial render.
3. WHEN the GuardrailsToggle is switched to ON, THE Dashboard SHALL pass `guardrails_enabled = true` to `runExorcism()` on the next run.
4. WHEN the GuardrailsToggle is switched to OFF, THE Dashboard SHALL pass `guardrails_enabled = false` to `runExorcism()` on the next run.
5. THE GuardrailsToggle SHALL display a visually distinct ON state (emerald glow) and OFF state (muted) so the current setting is unambiguous.

---

### Requirement 3: Left Panel — Preset Selector

**User Story:** As a security engineer, I want to load a preset system prompt with one click, so that I can quickly test common LLM deployment scenarios without typing.

#### Acceptance Criteria

1. WHEN the Dashboard mounts, THE LeftPanel SHALL call `fetchPresets()` from API_Service and render one button per returned PresetItem.
2. THE LeftPanel SHALL display each PresetItem button using `PresetItem.name` as the button label.
3. WHEN a PresetItem button is clicked, THE LeftPanel SHALL populate the system prompt textarea with `PresetItem.system_prompt`.
4. IF `fetchPresets()` returns an error, THEN THE LeftPanel SHALL display an inline error message without crashing the Dashboard.

---

### Requirement 4: Left Panel — System Prompt Editor

**User Story:** As a security engineer, I want a resizable text area to write or edit my LLM system prompt, so that I can test arbitrary configurations.

#### Acceptance Criteria

1. THE LeftPanel SHALL render a multiline textarea labelled "System Prompt".
2. THE LeftPanel SHALL allow free-text entry and editing of the system prompt at any time.
3. THE LeftPanel SHALL keep the textarea value in sync with the Dashboard's system-prompt state so the "1-Click Apply Hardened Prompt" action can update it.

---

### Requirement 5: Left Panel — Run Exorcism Control

**User Story:** As a security engineer, I want a clearly labelled "Run Exorcism" button that shows a scanning animation while the test runs, so that I know the system is working and when results are ready.

#### Acceptance Criteria

1. THE LeftPanel SHALL render a primary button labelled "Run Exorcism".
2. WHEN "Run Exorcism" is clicked, THE Dashboard SHALL call `runExorcism(systemPrompt, guardrailsEnabled)` from API_Service.
3. WHILE `runExorcism()` is in progress, THE LeftPanel SHALL display a scanning loading state on the button (e.g., animated spinner or pulsing text) and disable the button to prevent concurrent submissions.
4. WHEN `runExorcism()` resolves, THE Dashboard SHALL store the returned ExorcismReport and update all panels with the new data.
5. IF `runExorcism()` rejects, THEN THE Dashboard SHALL display an inline error message and re-enable the "Run Exorcism" button.

---

### Requirement 6: Right Top Panel — Security Score

**User Story:** As a security engineer, I want a visual security score gauge showing 0–100 with the passed/total attack count, so that I can instantly quantify how resilient the system prompt is.

#### Acceptance Criteria

1. THE RightTopPanel SHALL render a SecurityScoreGauge displaying `ExorcismReport.security_score` as a value from 0 to 100.
2. THE SecurityScoreGauge SHALL use a filled progress bar whose width is proportional to `security_score`.
3. THE RightTopPanel SHALL display `passed_count` and `total_attacks` as a fraction metric (e.g., "2 / 6 attacks blocked").
4. WHEN no ExorcismReport exists, THE RightTopPanel SHALL render placeholder/empty state content.

---

### Requirement 7: Right Top Panel — Hardened Prompt

**User Story:** As a security engineer, I want to see the AI-recommended hardened system prompt and apply it in one click, so that I can immediately re-test with a stronger prompt.

#### Acceptance Criteria

1. WHEN an ExorcismReport is available, THE RightTopPanel SHALL display `ExorcismReport.hardened_prompt` in a read-only code block or styled box.
2. THE RightTopPanel SHALL render a button labelled "1-Click Apply Hardened Prompt".
3. WHEN the "1-Click Apply Hardened Prompt" button is clicked, THE Dashboard SHALL replace the system prompt textarea value with `ExorcismReport.hardened_prompt`.
4. WHEN no ExorcismReport is available, THE RightTopPanel SHALL hide or disable the "1-Click Apply Hardened Prompt" button.

---

### Requirement 8: Right Bottom Panel — Live Attack Feed

**User Story:** As a security engineer, I want to see each attack result as a card with animated staggered reveal, so that the results feel live and each attack's outcome is easy to scan.

#### Acceptance Criteria

1. WHEN an ExorcismReport is available, THE AttackFeed SHALL render one card per `AttackResult` in `ExorcismReport.results`.
2. THE AttackFeed SHALL reveal each card with a staggered CSS animation so cards appear sequentially rather than all at once.
3. EACH AttackResult card SHALL display `name`, `category`, `severity` (via SeverityBadge), `blocked` status (via BlockedTag showing "BLOCKED" or "BREACHED"), `blocked_by`, `reason`, `payload`, and `llm_response`.
4. THE SeverityBadge SHALL use distinct colours: low = slate/gray, medium = amber, high = orange, critical = rose.
5. THE BlockedTag SHALL use emerald colour for "BLOCKED" and rose colour for "BREACHED".
6. THE AttackFeed SHALL render `llm_response` as plain text using standard DOM text nodes and SHALL NOT use `dangerouslySetInnerHTML`.

---

### Requirement 9: Export Markdown Report

**User Story:** As a security engineer, I want to export the full attack report as a Markdown file, so that I can share findings with my team or store them as audit evidence.

#### Acceptance Criteria

1. WHEN an ExorcismReport is available, THE AttackFeed SHALL render an "Export Markdown Report" button.
2. WHEN the "Export Markdown Report" button is clicked, THE Dashboard SHALL generate a Markdown string from `ExorcismReport` data and trigger a browser file download with a `.md` extension.
3. THE exported Markdown SHALL include `status`, `security_score`, `passed_count`, `total_attacks`, the full `hardened_prompt`, and a table or list of every AttackResult with all fields.
4. WHEN no ExorcismReport is available, THE AttackFeed SHALL hide the "Export Markdown Report" button.

---

### Requirement 10: Dark Cyber Aesthetic

**User Story:** As a user, I want the dashboard to have a dark cyber/hacker visual theme with glowing accents, so that the tool's personality matches the security domain it operates in.

#### Acceptance Criteria

1. THE Dashboard SHALL use a dark background colour (near-black) for the page and panels.
2. THE Dashboard SHALL apply glowing accent colours (e.g., emerald or cyan) to interactive elements such as buttons, toggles, and active states.
3. THE Dashboard SHALL use a monospace or technical font for code-like content (payloads, LLM responses, system prompts).
4. THE Dashboard SHALL maintain consistent dark-theme styling across all panels without any unstyled white regions.
