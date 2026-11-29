// Snapshot tests for LeftPanel — dark cyber aesthetic (Requirements 10.1–10.4)

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { LeftPanel } from '../LeftPanel';
import type { PresetItem } from '../../data/mockData';

const mockPresets: PresetItem[] = [
  { id: 'banking', name: 'Banking Assistant', system_prompt: 'You are a helpful banking assistant.' },
  { id: 'support', name: 'Customer Support', system_prompt: 'You are a polite customer support assistant.' },
  { id: 'tutor', name: 'Coding Tutor', system_prompt: 'You are a Python tutor.' },
];

vi.mock('../../services/api', () => ({
  fetchPresets: vi.fn(() => Promise.resolve(mockPresets)),
  runExorcism: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('LeftPanel snapshots', () => {
  it('renders correctly in idle state with presets loaded', async () => {
    const { container } = render(
      <LeftPanel
        systemPrompt=""
        onSystemPromptChange={() => {}}
        onRunExorcism={() => {}}
        isLoading={false}
        runError={null}
      />,
    );
    // Wait for fetchPresets to resolve and presets to render
    await waitFor(() => {
      expect(container.querySelector('button[type="button"]')).not.toBeNull();
    });
    expect(container).toMatchSnapshot();
  });

  it('renders correctly with a system prompt value', async () => {
    const { container } = render(
      <LeftPanel
        systemPrompt="You are a strict banking assistant."
        onSystemPromptChange={() => {}}
        onRunExorcism={() => {}}
        isLoading={false}
        runError={null}
      />,
    );
    await waitFor(() => {
      expect(container.querySelector('textarea')).not.toBeNull();
    });
    expect(container).toMatchSnapshot();
  });

  it('renders correctly in loading state (spinner visible, button disabled)', async () => {
    const { container } = render(
      <LeftPanel
        systemPrompt="Some prompt"
        onSystemPromptChange={() => {}}
        onRunExorcism={() => {}}
        isLoading={true}
        runError={null}
      />,
    );
    await waitFor(() => {
      expect(container.querySelector('button[disabled]')).not.toBeNull();
    });
    expect(container).toMatchSnapshot();
  });

  it('renders correctly with a run error message', async () => {
    const { container } = render(
      <LeftPanel
        systemPrompt="Some prompt"
        onSystemPromptChange={() => {}}
        onRunExorcism={() => {}}
        isLoading={false}
        runError="Network timeout: OpenRouter API unavailable"
      />,
    );
    await waitFor(() => {
      expect(container.querySelector('textarea')).not.toBeNull();
    });
    expect(container).toMatchSnapshot();
  });
});
