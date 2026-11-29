// Feature: prompt-exorcist-dashboard, Property 6: Security score gauge width

import { describe, it, expect, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { render, screen, cleanup, act } from '@testing-library/react';
import { RightTopPanel } from '../RightTopPanel';
import { arbScore, arbExorcismReport } from './generators';

afterEach(() => {
  cleanup();
});

// ---------------------------------------------------------------------------
// Property 6: Security score gauge width
// ---------------------------------------------------------------------------
// Feature: prompt-exorcist-dashboard, Property 6: Security score gauge width

describe('RightTopPanel — Property 6: Security score gauge width', () => {
  it('progressbar width equals `${score}%` and aria-valuenow equals score', () => {
    fc.assert(
      fc.property(arbExorcismReport, arbScore, (baseReport, score) => {
        const report = { ...baseReport, security_score: score };

        const { container, unmount } = render(
          <RightTopPanel report={report} onApplyHardenedPrompt={() => {}} />,
        );

        const bar = container.querySelector('[role="progressbar"]') as HTMLElement;

        expect(bar).not.toBeNull();
        expect(bar.style.width).toBe(`${score}%`);
        expect(Number(bar.getAttribute('aria-valuenow'))).toBe(score);

        unmount();
      }),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// Property 7: Fraction metric correctness
// ---------------------------------------------------------------------------
// Feature: prompt-exorcist-dashboard, Property 7: Fraction metric correctness

describe('RightTopPanel – Property 7: Fraction metric correctness', () => {
  it('rendered text contains both passed_count and total_attacks', () => {
    fc.assert(
      fc.property(arbExorcismReport, (report) => {
        const { container, unmount } = render(
          <RightTopPanel report={report} onApplyHardenedPrompt={() => {}} />,
        );

        const text = container.textContent ?? '';
        expect(text).toContain(String(report.passed_count));
        expect(text).toContain(String(report.total_attacks));

        unmount();
      }),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// Property 8: Hardened prompt display and apply round-trip
// ---------------------------------------------------------------------------
// Feature: prompt-exorcist-dashboard, Property 8: Hardened prompt display and apply round-trip

describe('RightTopPanel – Property 8: Hardened prompt display and apply round-trip', () => {
  it(
    'hardened_prompt appears verbatim and clicking apply calls onApplyHardenedPrompt',
    async () => {
      await fc.assert(
        fc.asyncProperty(arbExorcismReport, async (report) => {
          const onApply = { called: false };
          const onApplyHardenedPrompt = () => {
            onApply.called = true;
          };

          const { container, unmount } = render(
            <RightTopPanel report={report} onApplyHardenedPrompt={onApplyHardenedPrompt} />,
          );

          // hardened_prompt must appear verbatim somewhere in the rendered output
          expect(container.textContent).toContain(report.hardened_prompt);

          // The apply button must be present and clickable
          const applyButton = screen.getByRole('button', { name: /apply hardened prompt/i });
          expect(applyButton).toBeDefined();

          await act(async () => {
            applyButton.click();
          });
          expect(onApply.called).toBe(true);

          unmount();
        }),
        { numRuns: 100 },
      );
    },
    30_000,
  );
});

// ---------------------------------------------------------------------------
// Unit test 5.4: Skeleton shown when report is null (Requirements 6.4, 7.4)
// ---------------------------------------------------------------------------

describe('RightTopPanel – Unit 5.4: skeleton shown when report is null', () => {
  it('renders animate-pulse skeleton placeholders and hides the apply button when report is null', () => {
    const { container } = render(
      <RightTopPanel report={null} onApplyHardenedPrompt={() => {}} />,
    );

    // animate-pulse elements must be present (skeleton placeholders for score section)
    const pulseElements = container.querySelectorAll('.animate-pulse');
    expect(pulseElements.length).toBeGreaterThan(0);

    // "1-Click Apply Hardened Prompt" button must NOT be present
    const applyButton = container.querySelector('button');
    expect(applyButton).toBeNull();
  });
});
