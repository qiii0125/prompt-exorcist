import { useState } from 'react';
import type { ExorcismReport } from './data/mockData';
import { runExorcism } from './services/api';
import { Navbar } from './components/Navbar';
import { LeftPanel } from './components/LeftPanel';
import { RightTopPanel } from './components/RightTopPanel';
import { AttackFeed } from './components/AttackFeed';

export default function App() {
  const [systemPrompt, setSystemPrompt] = useState('');
  const [guardrailsEnabled, setGuardrailsEnabled] = useState(false);
  const [report, setReport] = useState<ExorcismReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);

  async function handleRunExorcism() {
    setIsLoading(true);
    setRunError(null);
    try {
      const result = await runExorcism(systemPrompt, guardrailsEnabled);
      setReport(result);
    } catch (err: unknown) {
      setRunError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleApplyHardenedPrompt() {
    if (report?.hardened_prompt) {
      setSystemPrompt(report.hardened_prompt);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Navbar */}
      <Navbar
        report={report}
        guardrailsEnabled={guardrailsEnabled}
        onGuardrailsToggle={setGuardrailsEnabled}
      />

      {/* Subtle grid background texture */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(16,185,129,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.8) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
        aria-hidden="true"
      />

      {/* Main layout — 3-column grid */}
      <main className="relative pt-14 h-screen flex gap-0 overflow-hidden">
        {/* Left panel */}
        <aside className="w-72 shrink-0 border-r border-zinc-800 bg-zinc-950/95 overflow-y-auto p-5">
          <LeftPanel
            systemPrompt={systemPrompt}
            onSystemPromptChange={setSystemPrompt}
            onRunExorcism={handleRunExorcism}
            isLoading={isLoading}
            runError={runError}
          />
        </aside>

        {/* Right side — split vertically */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Right top — score + hardened prompt */}
          <div className="h-72 shrink-0 border-b border-zinc-800 bg-zinc-950/80 overflow-y-auto p-5">
            <RightTopPanel
              report={report}
              onApplyHardenedPrompt={handleApplyHardenedPrompt}
            />
          </div>

          {/* Right bottom — attack feed */}
          <div className="flex-1 overflow-y-auto p-5 bg-zinc-950/60">
            <AttackFeed report={report} />
          </div>
        </div>
      </main>
    </div>
  );
}
