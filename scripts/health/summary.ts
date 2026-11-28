import { Tui } from '../tui';
import type { Snapshot } from './read';
import { HealthReport } from './report';
import { HealthScoreModel } from './score';

// The health meter as a person reads it (the owner, 28 November: "good information but hardly human readable"): the
// headline and each component as a meter, the costs summed with their largest parts, the ratchets above zero, the
// cheapest moves and the trend. The evidence (every source's hash, each P1's age, the method) is HealthReport.render,
// shown by `scripts/support health --sources`.
export class HealthSummary {
  static render(snapshot: Snapshot, previous: Snapshot[], c: boolean): string[] {
    const s = snapshot.components, aged = s.p1.defects.filter(d => d.cost > 0);
    const raised = s.debt.ratchets.filter(r => r.count > 0), rounds = s.cold.rounds.map(r => `${r.kind} ${r.total}`);
    return [
      `${Tui.bold(Tui.row('Project health', 18, s.verified ? this.n(s.headline) : 'unverified'), c)}  `
        + `${Tui.meter(s.headline, c)}  ${Tui.dim(`P0 blockers: ${s.p0.length ? s.p0.join(', ') : 'none'}`
          + `${s.verified ? '' : ` · provisional ${this.n(s.headline)}`}`, c)}`,
      this.line('  cold play', s.cold.value, c, rounds.length ? `${rounds.length} rounds: ${rounds.join(' · ')}` : 'none'),
      this.line('  features', s.feature.value, c, s.feature.value === null ? 'nothing asked of any aspect'
        : 'pins met among capabilities asked for 7 days or more, over the aspects asked anything'),
      ...s.feature.aspects.map(a => this.line(`    ${a.id} ${a.name}`, a.value, c,
        a.value === null ? 'nothing asked' : `${a.met}/${a.eligible}`)),
      `  costs${`−${this.n(s.p1.cost + s.debt.cost + (s.start?.cost ?? 0))}`.padStart(17)}  `
        + Tui.dim(`P1s over a week old −${s.p1.cost} (${aged.length} rows, the oldest ${this.oldest(aged)}) · `
        + `ratchets above zero −${s.debt.cost} (${raised.length}) · ${HealthScoreModel.said(s.start)}`, c),
      '', Tui.bold('Ratchets above zero', c), ...raised.map(r => `  ${Tui.row(r.name, 40, String(r.count), 6)}`),
      '', Tui.bold('Five cheapest moves', c), ...s.moves.map(m => `  +${this.n(m.net).padEnd(5)} ${m.text}`),
      ...s.moves.length ? [] : ['  none identified'],
      '', Tui.bold('Trend', c),
      ...[...previous.slice(-4), snapshot].map(p => `  ${p.date}  ${p.sha.slice(0, 9)}  ${HealthReport.headline(p)}`),
      '', Tui.dim('Performance is held by its own ratchets, outside this score. The evidence: --sources.', c),
    ];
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
