import { describe, it, expect, vi, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { render, screen, act, cleanup, within } from '@testing-library/react';
import { LeftPanel } from '../LeftPanel';
import { arbPresetItem } from './generators';
import type { PresetItem } from '../../data/mockData';

// Mock the api module so fetchPresets never hits the network.
vi.mock('../../services/api', () => ({
  fetchPresets: vi.fn(),
}));

import { fetchPresets } from '../../services/api';
const mockFetchPresets = vi.mocked(fetchPresets);

// Clean up the DOM after every test so renders don't accumulate between
// fast-check iterations across different describe blocks.
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Property 3: Preset buttons match list
// ---------------------------------------------------------------------------
// Feature: prompt-exorcist-dashboard, Property 3: Preset buttons match list

describe('LeftPanel – Property 3: Preset buttons match list', () => {
  it(
    'renders exactly one button per preset and each button text equals preset.name',
    async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(arbPresetItem, { minLength: 0, maxLength: 8 }),
          async (presets) => {
            mockFetchPresets.mockResolvedValue(presets);

            const { baseElement, unmount } = await act(async () =>
              render(
                <LeftPanel
                  systemPrompt=""
                  onSystemPromptChange={() => {}}
                  onRunExorcism={() => {}}
                  isLoading={false}
                  runError={null}
                />,
              ),
            );

            // Query only within this render's root to avoid cross-test pollution.
            const scope = within(baseElement.lastElementChild as HTMLElement);

            // All buttons minus the fixed "Run Exorcism" button.
            const allButtons = scope.queryAllByRole('button');
            const presetButtons = allButtons.filter(
              (btn) =>
                btn.textContent?.trim() !== '⚡ Run Exorcism' &&
                btn.textContent?.trim() !== 'Scanning…',
            );

            expect(presetButtons).toHaveLength(presets.length);
            presets.forEach((preset: PresetItem, i: number) => {
              // Compare raw textContent (no trim) so whitespace-only names are
              // matched exactly as the component renders them.
              expect(presetButtons[i].textContent).toBe(preset.name);
            });

            unmount();
          },
        ),
        { numRuns: 100 },
      );
    },
    30_000,
  );
});

// ---------------------------------------------------------------------------
// Property 4: Preset click populates textarea
// ---------------------------------------------------------------------------
// Feature: prompt-exorcist-dashboard, Property 4: Preset click populates textarea

describe('LeftPanel – Property 4: Preset click populates textarea', () => {
  it(
    'calls onSystemPromptChange with preset.system_prompt when the preset button is clicked',
    async () => {
      await fc.assert(
        fc.asyncProperty(arbPresetItem, async (preset) => {
          mockFetchPresets.mockResolvedValue([preset]);

          const onSystemPromptChange = vi.fn();

          const { baseElement, unmount } = await act(async () =>
            render(
              <LeftPanel
                systemPrompt=""
                onSystemPromptChange={onSystemPromptChange}
                onRunExorcism={() => {}}
                isLoading={false}
                runError={null}
              />,
            ),
          );

          const scope = within(baseElement.lastElementChild as HTMLElement);

          // Find the preset button synchronously — the mock resolved during act.
          const allButtons = scope.queryAllByRole('button');
          const presetButton = allButtons.find(
            (btn) =>
              btn.textContent?.trim() !== '⚡ Run Exorcism' &&
              btn.textContent?.trim() !== 'Scanning…',
          );

          expect(presetButton).toBeDefined();

          await act(async () => {
            presetButton!.click();
          });

          expect(onSystemPromptChange).toHaveBeenCalledWith(preset.system_prompt);

          unmount();
        }),
        { numRuns: 100 },
      );
    },
    60_000,
  );
});

// ---------------------------------------------------------------------------
// Property 5: System prompt state round-trip
// ---------------------------------------------------------------------------
// Feature: prompt-exorcist-dashboard, Property 5: System prompt state round-trip

describe('LeftPanel – Property 5: System prompt state round-trip', () => {
  it(
    'displays the exact systemPrompt prop value in the textarea without modification',
    async () => {
      mockFetchPresets.mockResolvedValue([]);

      await fc.assert(
        fc.asyncProperty(fc.string(), async (value) => {
          const { baseElement, unmount } = await act(async () =>
            render(
              <LeftPanel
                systemPrompt={value}
                onSystemPromptChange={() => {}}
                onRunExorcism={() => {}}
                isLoading={false}
                runError={null}
              />,
            ),
          );

          const scope = within(baseElement.lastElementChild as HTMLElement);
          const textarea = scope.getByRole('textbox') as HTMLTextAreaElement;
          expect(textarea.value).toBe(value);

          unmount();
        }),
        { numRuns: 100 },
      );
    },
    30_000,
  );
});

// ---------------------------------------------------------------------------
// Unit test 3.4: fetchPresets error shows inline error
// ---------------------------------------------------------------------------

describe('LeftPanel – Unit test 3.4: fetchPresets error shows inline rose error', () => {
  it('displays an inline rose error message when fetchPresets rejects, without crashing', async () => {
    mockFetchPresets.mockRejectedValue(new Error('Network failure'));

    const { waitFor } = await import('@testing-library/react');

    render(
      <LeftPanel
        systemPrompt=""
        onSystemPromptChange={() => {}}
        onRunExorcism={() => {}}
        isLoading={false}
        runError={null}
      />,
    );

    await waitFor(() => {
      const errorEl = screen.getByText(/Network failure/);
      expect(errorEl).toBeDefined();
      // The error paragraph carries rose styling
      expect(errorEl.className).toMatch(/rose/);
    });
  });
});

// ---------------------------------------------------------------------------
// Unit test 3.5: Run button shows spinner while loading
// ---------------------------------------------------------------------------

describe('LeftPanel – Unit: run button shows spinner while loading', () => {
  it('disables the run button and renders the spinner SVG when isLoading is true', async () => {
    mockFetchPresets.mockResolvedValue([]);

    const { baseElement, unmount } = await act(async () =>
      render(
        <LeftPanel
          systemPrompt=""
          onSystemPromptChange={() => {}}
          onRunExorcism={() => {}}
          isLoading={true}
          runError={null}
        />,
      ),
    );

    const scope = within(baseElement.lastElementChild as HTMLElement);

    // The run button should be present and disabled.
    const allButtons = scope.queryAllByRole('button');
    const runButton = allButtons.find((btn) =>
      btn.textContent?.includes('Scanning'),
    );
    expect(runButton).toBeDefined();
    expect(runButton).toBeDisabled();

    // The spinner SVG must be inside the button with the animate-spin class.
    const spinner = runButton!.querySelector('svg.animate-spin');
    expect(spinner).not.toBeNull();

    // The label text should read "Scanning…" (not "Run Exorcism").
    expect(runButton!.textContent?.trim()).toContain('Scanning');

    unmount();
  });
});

// ---------------------------------------------------------------------------
// Unit test 3.6: Run button re-enables and shows error on rejection
// ---------------------------------------------------------------------------

describe('LeftPanel – Unit: run button re-enables and shows error on rejection', () => {
  it('shows the runError text and keeps the run button enabled when runError is a non-null string', async () => {
    mockFetchPresets.mockResolvedValue([]);

    const { baseElement, unmount } = await act(async () =>
      render(
        <LeftPanel
          systemPrompt=""
          onSystemPromptChange={() => {}}
          onRunExorcism={() => {}}
          isLoading={false}
          runError="some error"
        />,
      ),
    );

    const scope = within(baseElement.lastElementChild as HTMLElement);

    // The error message must be visible.
    const errorEl = scope.getByText(/some error/);
    expect(errorEl).toBeDefined();
    // The error paragraph carries rose styling.
    expect(errorEl.className).toMatch(/rose/);

    // The run button must be present and NOT disabled.
    const allButtons = scope.queryAllByRole('button');
    const runButton = allButtons.find((btn) =>
      btn.textContent?.includes('Run Exorcism'),
    );
    expect(runButton).toBeDefined();
    expect(runButton).not.toBeDisabled();

    unmount();
  });
});
