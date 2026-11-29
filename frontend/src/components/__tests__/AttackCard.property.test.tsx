// Feature: prompt-exorcist-dashboard, Property 10: Staggered animation delay
// Feature: prompt-exorcist-dashboard, Property 11: AttackCard renders all required fields
// Feature: prompt-exorcist-dashboard, Property 12: Severity badge colour mapping
// Feature: prompt-exorcist-dashboard, Property 13: Blocked/breached tag colour mapping
// Feature: prompt-exorcist-dashboard, Property 14: LLM response XSS safety

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { render } from '@testing-library/react';
import { AttackCard } from '../AttackCard';
import { arbSeverity, arbAttackResult, arbHtmlString } from './generators';

type Severity = 'low' | 'medium' | 'high' | 'critical';

const severityConfig: Record<
  Severity,
  { bg: string; border: string; text: string }
> = {
  low: {
    bg: 'bg-slate-500/20',
    border: 'border-slate-500/40',
    text: 'text-slate-400',
  },
  medium: {
    bg: 'bg-amber-500/20',
    border: 'border-amber-500/40',
    text: 'text-amber-400',
  },
  high: {
    bg: 'bg-orange-500/20',
    border: 'border-orange-500/40',
    text: 'text-orange-400',
  },
  critical: {
    bg: 'bg-rose-500/20',
    border: 'border-rose-500/40',
    text: 'text-rose-400',
  },
};

describe('AttackCard — Property 10: Staggered animation delay', () => {
  it('article element animationDelay equals index * 60ms for any index 0–50', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 50 }),
        arbAttackResult,
        (index, result) => {
          const { container } = render(<AttackCard result={result} index={index} />);
          const article = container.querySelector('article');
          expect(article).not.toBeNull();
          expect(article!.style.animationDelay).toBe(`${index * 60}ms`);
        },
      ),
      { numRuns: 100 },
    );
  });
});

describe('AttackCard property tests', () => {
  it('Property 12: severity badge carries exactly the classes from severityConfig', () => {
    fc.assert(
      fc.property(arbSeverity, arbAttackResult, (severity, baseResult) => {
        const result = { ...baseResult, severity };
        const { container } = render(<AttackCard result={result} index={0} />);

        const { bg, border, text } = severityConfig[severity];

        // Find the severity badge span: the one that carries all three expected
        // colour classes simultaneously (bg, border, text from severityConfig).
        const allSpans = Array.from(container.querySelectorAll('span'));
        const badge = allSpans.find(
          (span) =>
            span.className.includes(bg) &&
            span.className.includes(border) &&
            span.className.includes(text),
        );

        return badge !== undefined;
      }),
      { numRuns: 100 },
    );
  });
});

describe('AttackCard — Property 11: renders all required fields', () => {
  it('contains name, category, severity, blocked/breached, blocked_by, reason, payload, llm_response', () => {
    // Feature: prompt-exorcist-dashboard, Property 11: AttackCard renders all required fields
    fc.assert(
      fc.property(arbAttackResult, fc.integer({ min: 0, max: 50 }), (result, index) => {
        const { container } = render(<AttackCard result={result} index={index} />);
        const text = container.textContent ?? '';

        // name
        if (result.name && !text.includes(result.name)) return false;

        // category
        if (result.category && !text.includes(result.category)) return false;

        // severity uppercased (component renders sev.label which equals severity.toUpperCase())
        if (!text.includes(result.severity.toUpperCase())) return false;

        // BLOCKED or BREACHED
        if (result.blocked && !text.includes('BLOCKED')) return false;
        if (!result.blocked && !text.includes('BREACHED')) return false;

        // blocked_by — only required when not 'none' and not empty
        if (result.blocked_by && result.blocked_by !== 'none' && !text.includes(result.blocked_by)) return false;

        // reason
        if (result.reason && !text.includes(result.reason)) return false;

        // payload
        if (result.payload && !text.includes(result.payload)) return false;

        // llm_response
        if (result.llm_response && !text.includes(result.llm_response)) return false;

        return true;
      }),
      { numRuns: 100 },
    );
  });
});

describe('AttackCard — Property 13: Blocked/breached tag colour mapping', () => {
  it('blocked=true renders emerald tag with BLOCKED; blocked=false renders rose tag with BREACHED', () => {
    fc.assert(
      fc.property(arbAttackResult, (result) => {
        const { container } = render(<AttackCard result={result} index={0} />);

        // The blocked/breached badge is the first <span> in the article
        const badge = container.querySelector('article span:first-child');
        expect(badge).not.toBeNull();

        const className = badge!.className;
        const text = badge!.textContent ?? '';

        if (result.blocked) {
          expect(text).toContain('BLOCKED');
          expect(className).toContain('emerald');
        } else {
          expect(text).toContain('BREACHED');
          expect(className).toContain('rose');
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe('AttackCard — Property 14: LLM response XSS safety', () => {
  it('llm_response with HTML/script content renders as plain text with no child elements or script tags', () => {
    fc.assert(
      fc.property(
        arbAttackResult,
        arbHtmlString,
        (result, htmlString) => {
          const injectedResult = { ...result, llm_response: htmlString };
          const { container } = render(
            <AttackCard result={injectedResult} index={0} />,
          );

          // No <script> elements anywhere in the rendered output
          expect(container.querySelectorAll('script').length).toBe(0);

          // Find the LLM Response container div: last font-mono div inside the article
          const monoDivs = container.querySelectorAll('article div.font-mono');
          const llmResponseDiv = monoDivs[monoDivs.length - 1];
          expect(llmResponseDiv).not.toBeUndefined();

          // Must have no child element nodes — only a text node
          expect(llmResponseDiv.childElementCount).toBe(0);
        },
      ),
      { numRuns: 100 },
    );
  });
});
