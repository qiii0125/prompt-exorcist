import type { ExorcismReport } from '../data/mockData';

interface NavbarProps {
  report: ExorcismReport | null;
  guardrailsEnabled: boolean;
  onGuardrailsToggle: (value: boolean) => void;
}

const statusConfig = {
  EXORCISED: {
    label: 'EXORCISED',
    bg: 'bg-emerald-500/20',
    border: 'border-emerald-500/50',
    text: 'text-emerald-400',
    glow: 'shadow-[0_0_8px_rgba(16,185,129,0.4)]',
    dot: 'bg-emerald-400',
  },
  HAUNTED: {
    label: 'HAUNTED',
    bg: 'bg-amber-500/20',
    border: 'border-amber-500/50',
    text: 'text-amber-400',
    glow: 'shadow-[0_0_8px_rgba(245,158,11,0.4)]',
    dot: 'bg-amber-400',
  },
  POSSESSED: {
    label: 'POSSESSED',
    bg: 'bg-rose-500/20',
    border: 'border-rose-500/50',
    text: 'text-rose-400',
    glow: 'shadow-[0_0_8px_rgba(244,63,94,0.4)]',
    dot: 'bg-rose-400',
  },
} as const;

export function Navbar({ report, guardrailsEnabled, onGuardrailsToggle }: NavbarProps) {
  const cfg = report ? statusConfig[report.status] : null;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-14 bg-zinc-950/95 border-b border-zinc-800 backdrop-blur-sm flex items-center px-6 gap-4">
      {/* Brand */}
      <div className="flex items-center gap-2 mr-auto">
        <span className="text-lg font-bold tracking-widest text-emerald-400 uppercase font-mono drop-shadow-[0_0_6px_rgba(52,211,153,0.6)]">
          ⚡ PromptExorcist
        </span>
      </div>

      {/* Status Badge */}
      {cfg && (
        <div
          className={`flex items-center gap-2 px-3 py-1 rounded border text-xs font-bold tracking-widest font-mono ${cfg.bg} ${cfg.border} ${cfg.text} ${cfg.glow}`}
        >
          <span className={`w-2 h-2 rounded-full animate-pulse ${cfg.dot}`} />
          {cfg.label}
        </div>
      )}

      {/* Guardrails Toggle */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest">Guardrails</span>
        <button
          type="button"
          role="switch"
          aria-checked={guardrailsEnabled}
          onClick={() => onGuardrailsToggle(!guardrailsEnabled)}
          className={`relative w-12 h-6 rounded-full border transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            guardrailsEnabled
              ? 'bg-emerald-500/30 border-emerald-500/70 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
              : 'bg-zinc-800 border-zinc-600'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full transition-all duration-300 ${
              guardrailsEnabled
                ? 'translate-x-6 bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
                : 'translate-x-0 bg-zinc-500'
            }`}
          />
        </button>
        <span
          className={`text-xs font-bold font-mono uppercase tracking-widest transition-colors duration-200 ${
            guardrailsEnabled ? 'text-emerald-400' : 'text-zinc-500'
          }`}
        >
          {guardrailsEnabled ? 'ON' : 'OFF'}
        </span>
      </div>
    </nav>
  );
}
