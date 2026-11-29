import type { ExorcismReport, PresetItem } from '../data/mockData';
import {
  MOCK_PRESETS,
  MOCK_REPORT_PROTECTED,
  MOCK_REPORT_UNPROTECTED,
} from '../data/mockData';

const USE_MOCK = false;
const API_BASE_URL = 'http://localhost:5000';

export async function fetchPresets(): Promise<PresetItem[]> {
  if (USE_MOCK) {
    return MOCK_PRESETS;
  }

  const res = await fetch(`${API_BASE_URL}/api/presets`);
  if (!res.ok) {
    throw new Error(`Failed to fetch presets: ${res.status}`);
  }
  const data = await res.json();
  return data.presets;
}

export async function runExorcism(
  systemPrompt: string,
  guardrailsEnabled: boolean
): Promise<ExorcismReport> {
  if (USE_MOCK) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    return guardrailsEnabled ? MOCK_REPORT_PROTECTED : MOCK_REPORT_UNPROTECTED;
  }

  const res = await fetch(`${API_BASE_URL}/api/exorcise`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_prompt: systemPrompt,
      guardrails_enabled: guardrailsEnabled,
    }),
  });

  if (!res.ok) {
    throw new Error(`Backend error: ${res.status}`);
  }

  return res.json();
}