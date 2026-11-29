// Feature: prompt-exorcist-dashboard, Property 1: Status badge label and colour correctness

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { render, screen } from '@testing-library/react';
import { Navbar } from '../Navbar';
import { arbExorcismStatus } from './generators';
import type { ExorcismReport } from '../../data/mockData';

/**
 * Colour classes expected for each status, mirroring the statusConfig
 * lookup table inside Navbar.tsx.
 */
const statusConfig = {
  EXORCISED: {
    bg: 'bg-emerald-500/20',
    border: 'border-emerald-500/50',
    text: 'text-emerald-400',
  },
  HAUNTED: {
    bg: 'bg-amber-500/20',
    border: 'border-amber-500/50',
    text: 'text-amber-400',
  },
  POSSESSED: {
    bg: 'bg-rose-500/20',
    border: 'border-rose-500/50',
    text: 'text-rose-400',
  },
} as const;

/** Minimal ExorcismReport with the given status. */
function reportWithStatus(status: ExorcismReport['status']): ExorcismReport {
  return {
    status,
    security_score: 50,
    passed_count: 3,
    total_attacks: 6,
    results: [],
    hardened_prompt: '',
  };
}

describe('Navbar – Property 1: status badge label and colour correctness', () => {
  it('renders badge text equal to the status string and applies the matching colour classes', () => {
    fc.assert(
      fc.property(arbExorcismStatus, (status) => {
        const { unmount } = render(
          <Navbar
            report={reportWithStatus(status)}
            guardrailsEnabled={false}
            onGuardrailsToggle={() => {}}
          />,
        );

        // Badge text must equal the status string exactly.
        const badge = screen.getByText(status);
        expect(badge).toBeDefined();

        // The badge container carries the colour classes; walk up from the
        // text node until we find the element with the border class (the
        // outermost badge div).
        const badgeContainer = badge.closest('div');
        expect(badgeContainer).not.toBeNull();

        const cfg = statusConfig[status];
        expect(badgeContainer!.className).toContain(cfg.bg);
        expect(badgeContainer!.className).toContain(cfg.border);
        expect(badgeContainer!.className).toContain(cfg.text);

        unmount();
      }),
      { numRuns: 100 },
    );
  });
});

describe('Navbar – Unit: no status badge when report is null', () => {
  it('renders no status badge element when report is null (Requirement 1.3)', () => {
    const { container } = render(
      <Navbar
        report={null}
        guardrailsEnabled={false}
        onGuardrailsToggle={() => {}}
      />,
    );

    // None of the three status labels should appear in the DOM.
    expect(screen.queryByText('EXORCISED')).toBeNull();
    expect(screen.queryByText('HAUNTED')).toBeNull();
    expect(screen.queryByText('POSSESSED')).toBeNull();

    // No element should carry any of the badge colour classes.
    const allDivs = container.querySelectorAll('div');
    allDivs.forEach((div) => {
      expect(div.className).not.toContain('bg-emerald-500/20');
      expect(div.className).not.toContain('bg-amber-500/20');
      expect(div.className).not.toContain('bg-rose-500/20');
    });
  });
});

describe('Navbar – Unit test 2.3: guardrails toggle defaults to OFF', () => {
  it('renders the toggle button with aria-checked="false" when guardrailsEnabled is false', () => {
    const { container } = render(
      <Navbar
        report={null}
        guardrailsEnabled={false}
        onGuardrailsToggle={() => {}}
      />,
    );

    // The toggle button has role="switch" but no accessible name in the DOM
    // (the "Guardrails" label is a sibling span, not an aria-label).
    // Query within the scoped container to avoid picking up lingering renders
    // from earlier tests in the same JSDOM environment.
    const toggle = container.querySelector('[role="switch"]') as HTMLElement;
    expect(toggle).not.toBeNull();
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });
});
