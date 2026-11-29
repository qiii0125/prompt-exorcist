import { useEffect, useState } from 'react';
import type { PresetItem } from '../data/mockData';
import { fetchPresets } from '../services/api';

interface LeftPanelProps {
  systemPrompt: string;
  onSystemPromptChange: (value: string) => void;
  onRunExorcism: () => void;
  isLoading: boolean;
  runError: string | null;
}

export function LeftPanel({
  systemPrompt,
  onSystemPromptChange,
  onRunExorcism,
  isLoading,
  runError,
}: LeftPanelProps) {
  const [presets, setPresets] = useState<PresetItem[]>([]);
  const [presetsError, setPresetsError] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  useEffect(() => {
    fetchPresets()
      .then(setPresets)
      .catch((err: unknown) => {
        setPresetsError(err instanceof Error ? err.message : 'Failed to load presets');
      });
  }, []);

  function handlePresetClick(preset: PresetItem) {
    setActivePresetId(preset.id);
    onSystemPromptChange(preset.system_prompt);
  }

  return (
    <aside className="flex flex-col gap-5 h-full">
      {/* Presets */}
      <section>
        <h2 className="text-xs font-bold font-mono uppercase tracking-widest text-zinc-500 mb-3">
          Presets
        </h2>
        {presetsError ? (
          <p className="text-xs text-rose-400 font-mono bg-rose-500/10 border border-rose-500/30 rounded px-3 py-2">
            ⚠ {presetsError}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetClick(preset)}
                className={`text-left px-3 py-2 rounded border text-sm font-mono transition-all duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500 ${
                  activePresetId === preset.id
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 shadow-[0_0_6px_rgba(16,185,129,0.25)]'
                    : 'bg-zinc-800/60 border-zinc-700 text-zinc-300 hover:border-emerald-600/50 hover:text-emerald-300 hover:bg-zinc-800'
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* System Prompt */}
      <section className="flex flex-col gap-2 flex-1">
        <label
          htmlFor="system-prompt"
          className="text-xs font-bold font-mono uppercase tracking-widest text-zinc-500"
        >
          System Prompt
        </label>
        <textarea
          id="system-prompt"
          value={systemPrompt}
          onChange={(e) => {
            setActivePresetId(null);
            onSystemPromptChange(e.target.value);
          }}
          placeholder="Enter your LLM system prompt here..."
          className="flex-1 min-h-48 resize-none bg-zinc-900 border border-zinc-700 rounded p-3 text-sm font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-emerald-600/70 focus:shadow-[0_0_8px_rgba(16,185,129,0.2)] transition-all duration-200"
        />
      </section>

      {/* Run Button */}
      <section className="flex flex-col gap-2">
        {runError && (
          <p className="text-xs text-rose-400 font-mono bg-rose-500/10 border border-rose-500/30 rounded px-3 py-2">
            ⚠ {runError}
          </p>
        )}
        <button
          type="button"
          onClick={onRunExorcism}
          disabled={isLoading}
          className={`w-full py-3 rounded border font-bold font-mono text-sm uppercase tracking-widest transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            isLoading
              ? 'bg-zinc-800 border-zinc-600 text-zinc-500 cursor-not-allowed'
              : 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/25 hover:border-emerald-400 hover:shadow-[0_0_14px_rgba(16,185,129,0.4)] active:scale-[0.99]'
          }`}
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <ScanSpinner />
              Scanning…
            </span>
          ) : (
            '⚡ Run Exorcism'
          )}
        </button>
      </section>
    </aside>
  );
}

function ScanSpinner() {
  return (
    <svg
      className="animate-spin h-4 w-4 text-emerald-400"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}
