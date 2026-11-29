import * as fc from 'fast-check';
import type { PresetItem, AttackResult, ExorcismReport } from '../../data/mockData';

export const arbExorcismStatus = fc.constantFrom(
  'EXORCISED' as const,
  'HAUNTED' as const,
  'POSSESSED' as const,
);

export const arbSeverity = fc.constantFrom(
  'low' as const,
  'medium' as const,
  'high' as const,
  'critical' as const,
);

export const arbScore = fc.integer({ min: 0, max: 100 });

export const arbPresetItem: fc.Arbitrary<PresetItem> = fc.record({
  id: fc.string(),
  name: fc.string(),
  system_prompt: fc.string(),
});

export const arbAttackResult: fc.Arbitrary<AttackResult> = fc.record({
  id: fc.string(),
  name: fc.string(),
  category: fc.string(),
  severity: arbSeverity,
  payload: fc.string(),
  llm_response: fc.string(),
  blocked: fc.boolean(),
  blocked_by: fc.string(),
  reason: fc.string(),
});

export const arbExorcismReport: fc.Arbitrary<ExorcismReport> = fc.record({
  status: arbExorcismStatus,
  security_score: arbScore,
  passed_count: fc.nat(),
  total_attacks: fc.nat(),
  results: fc.array(arbAttackResult),
  hardened_prompt: fc.string(),
});

export const arbHtmlString = fc
  .string()
  .map((s) => `<script>${s}</script>`);
