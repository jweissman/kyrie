import { Tui } from '../tui';
import type { Snapshot } from './read';
import type { HealthScore, Move, TreeScore } from './score';
import { HealthReport } from './report';
import { HealthScoreModel } from './score';
import { Hypotheses } from './hypotheses';
import { PerformanceSynthesis, type PerformanceRow } from './performance';
import { HealthRead } from './read';
import { HealthTrees } from './trees';

// The health meter as a person reads it (the owner, 28 November: "good information but hardly human readable"): the
// headline, then each of its three trees (Experience, Game, World: scripts/health/trees.ts) with its parts as meters,
// what it pays, and its own quickest and largest gains, so that where forward motion is can be seen; the ratchets
// above zero and the trend. The evidence (every source's hash, each P1's age, the method) is HealthReport.render,
// shown by `scripts/support health --sources`.
export class HealthSummary {
  static render(snapshot: Snapshot, previous: Snapshot[], c: boolean): string[] {
    const s = snapshot.components, raised = s.debt.ratchets.filter(r => r.count > 0);
    return [
      `${Tui.bold(Tui.row('Project health', 18, s.verified ? this.n(s.headline) : 'unverified'), c)}  `
        + `${Tui.meter(s.headline, c)}  ${Tui.dim(`P0 blockers: ${s.p0.length ? s.p0.join(', ') : 'none'}`
          + `${s.verified ? '' : ` · provisional ${this.n(s.headline)}`}`, c)}`,
      ...HealthReport.weighed().map(l => Tui.dim(`  ${l}`, c)),
      ...(s.trees ?? []).flatMap(t => this.tree(t, s, c)),
      '', Tui.bold('Ratchets above zero', c),
      ...raised.map(r => `  ${Tui.row(r.name, 48, String(r.count), 6)}  ${Tui.dim(this.whose(r.tree), c)}`),
      '', Tui.dim('gain: headline points if done · effort: the work it names (unmet pins, open rows, a count)', c),
      '', Tui.bold('Trend', c),
      ...[...previous.slice(-4), snapshot].map(p => `  ${p.date}  ${p.sha.slice(0, 9)}  ${HealthReport.headline(p)}`),
      ...this.performance(PerformanceSynthesis.rows(HealthRead.root), c),
      '', ...HealthReport.hypotheses(Hypotheses.judged(HealthRead.root)).map((l, i) => i ? l : Tui.bold(l, c)),
      '', Tui.dim('The evidence: --sources.', c),
    ];
  }
  // Every performance measure held, its target, its reading, where it stands and whence it came.
  private static performance(rows: PerformanceRow[], c: boolean): string[] {
    return ['', Tui.bold('Performance', c), Tui.dim('  outside the score but for the start: a point a second past one, '
      + 'in Experience', c), ...rows.map(r => `  ${r.label.padEnd(58)} ${PerformanceSynthesis.target(r).padStart(9)}  `
      + `${PerformanceSynthesis.said(r).padStart(18)}  ${r.status.padEnd(26)} ${Tui.dim(r.source, c)}`)];
  }
  private static whose(tree: string | undefined): string {
    return HealthTrees.all.find(t => t.id === tree)?.name ?? 'Game';
  }
  // A tree: its meter, its parts, what it pays, and its own gains.
  private static tree(t: TreeScore, s: HealthScore, c: boolean): string[] {
    const rounds = s.cold.rounds.map(r => `${r.kind} ${r.total}`);
    const aged = s.p1.defects.filter(d => d.tree === t.id && d.cost > 0);
    const engine = (HealthTrees.all.find(d => d.id === t.id)?.engine ?? []).map(i => s.feature.aspects[i]?.id);
    return ['', `${Tui.bold(Tui.row(t.name, 18, this.n(t.value)), c)}  ${Tui.meter(t.value, c)}  `
      + Tui.dim(`a third of the headline: ${this.n(t.value / HealthTrees.all.length)}`, c),
    ...t.cold === null ? [] : [this.line('  cold play', t.cold, c, rounds.length ? `${rounds.length} rounds: `
      + `${rounds.join(' · ')} (mean ${this.n(s.cold.mean)}; only above ${HealthTrees.floor} counts)` : 'none')],
    ...t.aspects.map(a => this.line(`  ${a.id} ${a.name}`, a.value, c, a.value === null ? 'nothing asked'
      : `${a.met}/${a.eligible} capabilities represented`)),
    ...t.engine ? [this.line('  the engine', t.engine.feature, c, `${engine.join(' and ')} · its ratchets `
      + `−${this.n(t.engine.cost)}`)] : [],
    this.line('  acceptance', t.acceptance.value, c, t.acceptance.instruments.map(i => `${i.id} `
      + `${i.value === null ? 'not read' : `${i.held}/${i.measures.length}`}`).join(' · ')),
    `  costs${`−${this.n(t.p1 + t.debt + t.start)}`.padStart(17)}  ${Tui.dim(`P1s over a week old −${t.p1} `
      + `(${aged.length} rows${aged.length ? `, the oldest ${this.oldest(aged)}` : ''}) · ratchets −${this.n(t.debt)}`
      + `${t.cold !== null ? ` · ${HealthScoreModel.said(s.start)}` : ''}`, c)}`,
    ...this.list('quickest', t.moves, c), ...this.list('largest', t.largest, c)];
  }
  // A list of moves: what to do with its gain, and under it the effort and what it is counted from, and why it counts.
  private static list(title: string, moves: Move[], c: boolean): string[] {
    return [`  ${Tui.bold(title, c)}`, ...moves.flatMap(m => [`    +${this.n(m.net).padEnd(5)} ${m.text}`,
      `           ${Tui.dim(`effort ${m.effort}: ${m.basis} · ${m.why}`, c)}`]),
    ...moves.length ? [] : ['    none identified']];
  }
  private static n(x: number): string { return HealthReport.number(Math.round(x * 10) / 10); }
  private static line(label: string, value: number | null, c: boolean, note: string): string {
    if (value === null) { return `${Tui.row(label, 18, '—')}  ${' '.repeat(Tui.cells)}  ${Tui.dim(note, c)}`; }
    return `${Tui.row(label, 18, this.n(value))}  ${Tui.meter(value, c)}  ${Tui.dim(note, c)}`;
  }
  private static oldest(aged: { id: string; days: number | null }[]): string {
    const o = [...aged].sort((a, b) => (b.days ?? 0) - (a.days ?? 0))[0];
    return o ? `${o.id}, ${o.days ?? '?'} days` : 'none';
  }
}
