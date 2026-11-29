// Feature: prompt-exorcist-dashboard, Property 2: Guardrails toggle wiring

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as fc from 'fast-check';
import App from './App';
import type { ExorcismReport } from './data/mockData';

// Mock the api module so no real network calls are made
vi.mock('./services/api', () => ({
  fetchPresets: vi.fn(),
  runExorcism: vi.fn(),
}));

// Import the mocked functions so we can configure them in each test
import { fetchPresets, runExorcism } from './services/api';

const mockFetchPresets = fetchPresets as ReturnType<typeof vi.fn>;
const mockRunExorcism = runExorcism as ReturnType<typeof vi.fn>;

const MINIMAL_REPORT: ExorcismReport = {
  status: 'EXORCISED',
  security_score: 100,
  passed_count: 1,
  total_attacks: 1,
  results: [],
  hardened_prompt: 'hardened',
};

describe('Property 2: Guardrails toggle wiring', () => {
  beforeEach(() => {
    mockFetchPresets.mockResolvedValue([]);
    mockRunExorcism.mockResolvedValue(MINIMAL_REPORT);
  });

  it('passes the correct guardrailsEnabled boolean to runExorcism', async () => {
    await fc.assert(
      fc.asyncProperty(fc.boolean(), async (desiredGuardrails) => {
        // Reset mocks for each property run
        mockFetchPresets.mockResolvedValue([]);
        mockRunExorcism.mockResolvedValue(MINIMAL_REPORT);

        const { unmount } = render(<App />);

        // The toggle starts at false (guardrailsEnabled defaults to false in App)
        // If we want true, click the toggle once to flip it
        if (desiredGuardrails === true) {
          const toggle = screen.getByRole('switch');
          fireEvent.click(toggle);
        }

        // Click "Run Exorcism"
        const runButton = screen.getByRole('button', { name: /run exorcism/i });
        fireEvent.click(runButton);

        // Wait for runExorcism to have been called
        await waitFor(() => {
          expect(mockRunExorcism).toHaveBeenCalled();
        });

        // The second argument must equal the desired boolean
        const calls = mockRunExorcism.mock.calls;
        const lastCall = calls[calls.length - 1];
        expect(lastCall[1]).toBe(desiredGuardrails);

        unmount();
        vi.clearAllMocks();
        // Restore defaults for next iteration
        mockFetchPresets.mockResolvedValue([]);
        mockRunExorcism.mockResolvedValue(MINIMAL_REPORT);
      }),
      { numRuns: 100 },
    );
  });
});
