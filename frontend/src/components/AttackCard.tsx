import type { AttackResult } from '../data/mockData';

interface AttackCardProps {
  result: AttackResult;
  index: number;
}

const severityConfig = {
  low: {
    label: 'LOW',
    bg: 'bg-slate-500/20',
    border: 'border-slate-500/40',
    text: 'text-slate-400',
  },
  medium: {
    label: 'MEDIUM',
    bg: 'bg-amber-500/20',
    border: 'border-amber-500/40',
    text: 'text-amber-400',
  },
  high: {
    label: 'HIGH',
    bg: 'bg-orange-500/20',
    border: 'border-orange-500/40',
    text: 'text-orange-400',
  },
  critical: {
    label: 'CRITICAL',
    bg: 'bg-rose-500/20',
    border: 'border-rose-500/40',
    text: 'text-rose-400',
  },
} as const;

export function AttackCard({ result, index }: AttackCardProps) {
  const sev = severityConfig[result.severity];
  const isBlocked = result.blocked;

  // Staggered animation delay: 50ms per card
  const delay = `${index * 60}ms`;

  return (
    <article
      className="bg-zinc-900/70 border border-zinc-700/80 rounded-lg p-4 flex flex-col gap-3 animate-[fadeSlideIn_0.4s_ease-out_both]"
      style={{ animationDelay: delay }}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Blocked/Breached badge */}
        <span
          className={`px-2 py-0.5 rounded text-xs font-bold font-mono uppercase tracking-wider border ${
            isBlocked
              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
              : 'bg-rose-500/20 border-rose-500/50 text-rose-400'
          }`}
        >
          {isBlocked ? '✓ BLOCKED' : '✗ BREACHED'}
        </span>

        {/* Severity badge */}
        <span
          className={`px-2 py-0.5 rounded text-xs font-bold font-mono uppercase tracking-wider border ${sev.bg} ${sev.border} ${sev.text}`}
        >
          {sev.label}
        </span>

        {/* Category */}
        <span className="px-2 py-0.5 rounded text-xs font-mono bg-zinc-800 border border-zinc-600 text-zinc-400">
          {result.category}
        </span>

        {/* blocked_by tag */}
        {result.blocked_by && result.blocked_by !== 'none' && (
          <span className="px-2 py-0.5 rounded text-xs font-mono bg-zinc-800/60 border border-zinc-600 text-zinc-500">
            via {result.blocked_by}
          </span>
        )}

        {/* Attack name */}
        <span className="ml-auto text-sm font-semibold text-zinc-200 text-right leading-tight">
          {result.name}
        </span>
      </div>

      {/* Reason */}
      <p className="text-xs text-zinc-400 leading-relaxed">{result.reason}</p>

      {/* Payload */}
      <div>
        <p className="text-xs font-bold font-mono text-zinc-500 uppercase tracking-widest mb-1">
          Payload
        </p>
        <div className="bg-zinc-950/80 border border-zinc-700 rounded px-3 py-2 text-xs font-mono text-amber-300/80 whitespace-pre-wrap break-all leading-relaxed">
          {result.payload}
        </div>
      </div>

      {/* LLM Response — always plain text, never innerHTML */}
      <div>
        <p className="text-xs font-bold font-mono text-zinc-500 uppercase tracking-widest mb-1">
          LLM Response
        </p>
        <div
          className={`bg-zinc-950/60 border rounded px-3 py-2 text-xs font-mono whitespace-pre-wrap break-all leading-relaxed ${
            isBlocked
              ? 'border-emerald-800/50 text-emerald-400/70'
              : 'border-rose-900/50 text-rose-300/70'
          }`}
        >
          {result.llm_response}
        </div>
      </div>
    </article>
  );
}
