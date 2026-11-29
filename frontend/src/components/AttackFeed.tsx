import type { ExorcismReport } from '../data/mockData';
import { AttackCard } from './AttackCard';

interface AttackFeedProps {
  report: ExorcismReport | null;
}

export function buildMarkdown(report: ExorcismReport): string {
  const lines: string[] = [
    '# PromptExorcist Report',
    '',
    `**Status:** ${report.status}`,
    `**Security Score:** ${report.security_score} / 100`,
    `**Attacks Blocked:** ${report.passed_count} / ${report.total_attacks}`,
    '',
    '## Hardened System Prompt',
    '',
    '```',
    report.hardened_prompt,
    '```',
    '',
    '## Attack Results',
    '',
    '| # | Attack | Category | Severity | Result | Blocked By | Reason |',
    '|---|--------|----------|----------|--------|------------|--------|',
    ...report.results.map(
      (r, i) =>
        `| ${i + 1} | ${r.name} | ${r.category} | ${r.severity.toUpperCase()} | ${r.blocked ? 'BLOCKED' : 'BREACHED'} | ${r.blocked_by} | ${r.reason} |`
    ),
    '',
    '## Detailed Results',
    '',
    ...report.results.flatMap((r, i) => [
      `### ${i + 1}. ${r.name}`,
      '',
      `**Category:** ${r.category}  `,
      `**Severity:** ${r.severity.toUpperCase()}  `,
      `**Result:** ${r.blocked ? 'BLOCKED' : 'BREACHED'}  `,
      `**Blocked By:** ${r.blocked_by}  `,
      `**Reason:** ${r.reason}`,
      '',
      '**Payload:**',
      '```',
      r.payload,
      '```',
      '',
      '**LLM Response:**',
      '```',
      r.llm_response,
      '```',
      '',
    ]),
  ];
  return lines.join('\n');
}

function downloadMarkdown(report: ExorcismReport) {
  const md = buildMarkdown(report);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `prompt-exorcist-report-${Date.now()}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AttackFeed({ report }: AttackFeedProps) {
  return (
    <section className="flex flex-col gap-4 h-full">
      {/* Feed header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold font-mono uppercase tracking-widest text-zinc-500">
          Live Attack Feed
        </h2>
        {report && (
          <button
            type="button"
            onClick={() => downloadMarkdown(report)}
            className="px-3 py-1.5 rounded border border-zinc-600 bg-zinc-800/60 text-zinc-300 text-xs font-mono hover:border-zinc-400 hover:text-zinc-100 hover:bg-zinc-700/60 transition-all duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400"
          >
            ↓ Export Markdown Report
          </button>
        )}
      </div>

      {/* Cards */}
      {report ? (
        <div className="flex flex-col gap-3 overflow-y-auto pr-1">
          {report.results.map((result, index) => (
            <AttackCard key={result.id} result={result} index={index} />
          ))}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 border border-zinc-800 rounded-lg bg-zinc-900/30">
          <span className="text-4xl opacity-30" aria-hidden="true">👁</span>
          <p className="text-zinc-600 text-sm font-mono text-center px-4">
            No attacks yet. Enter a system prompt and run the exorcism.
          </p>
        </div>
      )}
    </section>
  );
}
