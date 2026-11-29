import type { ExorcismReport } from '../data/mockData';

interface RightTopPanelProps {
  report: ExorcismReport | null;
  onApplyHardenedPrompt: () => void;
}

function scoreColour(score: number): string {
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-rose-500';
}

function scoreGlow(score: number): string {
  if (score >= 80) return 'shadow-[0_0_10px_rgba(16,185,129,0.6)]';
  if (score >= 50) return 'shadow-[0_0_10px_rgba(245,158,11,0.6)]';
  return 'shadow-[0_0_10px_rgba(244,63,94,0.6)]';
}

function scoreTextColour(score: number): string {
  if (score >= 80) return 'text-emerald-400';
  if (score >= 50) return 'text-amber-400';
  return 'text-rose-400';
}

export function RightTopPanel({ report, onApplyHardenedPrompt }: RightTopPanelProps) {
  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Security Score */}
      <section>
        <h2 className="text-xs font-bold font-mono uppercase tracking-widest text-zinc-500 mb-3">
          Security Score
        </h2>
        {report ? (
          <>
            <div className="flex items-end gap-3 mb-3">
              <span
                className={`text-5xl font-bold font-mono tabular-nums leading-none ${scoreTextColour(report.security_score)}`}
              >
                {report.security_score}
              </span>
              <span className="text-zinc-500 font-mono text-lg mb-1">/ 100</span>
              <span className="ml-auto text-sm font-mono text-zinc-400">
                <span className="text-zinc-200 font-bold">{report.passed_count}</span>
                <span className="text-zinc-500"> / {report.total_attacks} attacks blocked</span>
              </span>
            </div>
            {/* Progress bar */}
            <div className="relative h-3 bg-zinc-800 rounded-full overflow-hidden border border-zinc-700">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${scoreColour(report.security_score)} ${scoreGlow(report.security_score)}`}
                style={{ width: `${report.security_score}%` }}
                role="progressbar"
                aria-valuenow={report.security_score}
                aria-valuemin={0}
                aria-valuemax={100}
              />
              {/* Scan line animation */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-[shimmer_2s_infinite]" />
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <div className="h-12 bg-zinc-800/50 rounded animate-pulse" />
            <div className="h-3 bg-zinc-800/50 rounded-full animate-pulse" />
          </div>
        )}
      </section>

      {/* Hardened Prompt */}
      <section className="flex flex-col gap-2 flex-1 min-h-0">
        <h2 className="text-xs font-bold font-mono uppercase tracking-widest text-zinc-500">
          Hardened System Prompt
        </h2>
        {report ? (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto bg-zinc-900/80 border border-zinc-700 rounded p-3 text-xs font-mono text-zinc-300 leading-relaxed whitespace-pre-wrap break-words">
              {report.hardened_prompt}
            </div>
            <button
              type="button"
              onClick={onApplyHardenedPrompt}
              className="w-full py-2 rounded border border-cyan-500/50 bg-cyan-500/10 text-cyan-300 text-sm font-bold font-mono uppercase tracking-widest hover:bg-cyan-500/20 hover:border-cyan-400 hover:shadow-[0_0_12px_rgba(6,182,212,0.4)] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
            >
              ✦ 1-Click Apply Hardened Prompt
            </button>
          </>
        ) : (
          <div className="flex-1 bg-zinc-800/30 border border-zinc-700/50 rounded flex items-center justify-center">
            <p className="text-zinc-600 text-xs font-mono">Run an exorcism to see recommendations</p>
          </div>
        )}
      </section>
    </div>
  );
}
