import { MissionExit, type Condition } from './exit';
import { HealthPace } from './pace';
import { FeatureCoverage } from '../features/coverage';
import { Tui } from '../tui';
import { HealthReport } from './report';
import { PerformanceSynthesis, type PerformanceRow } from './performance';
import { HealthRead, type Snapshot } from './read';
import { HealthScoreModel, type HealthScore, type TreeScore } from './score';
import { HealthTrees } from './trees';

// The health meter's default reading (the owner, 29 November: "a cleaner printout as the default of `support health`
// with largely the overall numbers, perf and the bigger drivers of the score for better or worse"): the headline and
// its three trees as meters, the performance measures that have a target against it, and the five largest drivers
// of the headline each way, every one in headline points: what a part brings (a third of its weight times its
// reading), what a cost takes (a third of it). The trees in full, every ratchet, the gains and the trend are
// HealthSummary's (--full); the evidence HealthReport's (--sources).
export interface Driver { points: number; what: string; tree: string; note: string }
export class HealthCompact {
  static render(snapshot: Snapshot, previous: Snapshot[], c: boolean): string[] {
    const s = snapshot.components, trees = s.trees ?? [];
    return [...this.mission(MissionExit.conditions(), c), '',
      `${Tui.bold(Tui.row('Project health', 18, s.verified ? this.n(s.headline) : 'unverified'), c)}  `
        + `${Tui.meter(s.headline, c)}  ${Tui.dim(`P0 blockers: ${s.p0.length ? s.p0.join(', ') : 'none'} · the last `
          + `snapshots ${[...previous.slice(-3), snapshot].map(p => this.n(p.components.headline)).join(' → ')}`, c)}`,
      ...trees.map(t => `  ${Tui.row(t.name, 16, this.n(t.value))}  ${Tui.meter(t.value, c)}  ${Tui.dim(this.parts(t),
        c)}`),
      ...this.features(snapshot, c),
      ...this.performance(PerformanceSynthesis.rows(HealthRead.root), c),
      '', ...HealthPace.said(HealthPace.read(HealthRead.root, new Date().toISOString().slice(0, 10))),
      ...this.drivers('Drivers, for better', this.better(s).slice(0, 5), c),
      ...this.drivers('Drivers, for worse', this.worse(s).slice(0, 5), c),
      ...trees.some(t => t.raw < 0 || t.raw > 100) ? [Tui.dim('  (a tree is held between 0 and 100: its drivers are '
        + 'counted before that)', c)] : [],
      '', Tui.dim('The trees in full, every ratchet, the gains and the trend: --full. The evidence: --sources.', c)];
  }
  // The mission first (the owner, 30 November: "it would be nice to point north … mission pins in project health"):
  // M22-beta's exit conditions as the instruments read them (MissionExit), each a line: how far it stands, and its
  // first piece of evidence.
  static mission(cs: Condition[], c: boolean): string[] {
    const proved = cs.filter(x => x.proved).length, human = cs.filter(x => x.human).length;
    return [`${Tui.bold(`M22-beta: ${proved} of ${cs.length} exit conditions structurally proved, ${human} accepted by `
      + 'a human', c)}`, ...cs.map(x => `  ${x.n}. ${Tui.row(x.name, 24, this.stands(x))}  ${Tui.dim((x.evidence[0] ?? '')
      .slice(0, 110), c)}`)];
  }
  static stands(x: Condition): string {
    return x.human ? 'accepted' : x.proved ? 'proved' : x.implemented ? 'built' : 'not built';
  }
  // The map's coverage, aspect by aspect, from the feature files (doc/architecture/registers.md).
  static features(snapshot: Snapshot, c: boolean): string[] {
    const by = snapshot.features ?? [], all = by.reduce((n, a) => n + a.capabilities, 0);
    if (!by.length) { return []; }
    return ['', `${Tui.bold('Features', c)}  ${Tui.dim(`${by.reduce((n, a) => n + a.represented, 0)} of ${all} `
      + 'capabilities with a representative (bun scripts/features.ts census)', c)}`,
    ...by.map(a => `  ${`${a.n} ${a.name}`.padEnd(16)} ${Tui.meter(100 * a.represented / Math.max(1, a.capabilities), c, 10)} `
      + `${FeatureCoverage.said(a)}`)];
  }
  // A tree's parts in a line: each part's reading, then what it pays.
  static parts(t: TreeScore): string {
    // What the tree is scored by, not its aspects' coverage, which is no part of it (the Features section has it).
    return [...t.owner === null || t.owner === undefined ? [] : [`the owner's verdict ${this.v(t.owner)}`],
      ...t.cold === null ? [] : [`cold play ${this.v(t.cold)}`],
      ...t.performance === null || t.performance === undefined ? [] : [`performance ${this.v(t.performance)}`],
      `acceptance ${this.v(t.acceptance.value)}`, `costs −${this.n(t.p1 + t.debt + t.start)}`].join(' · ');
  }
  // What each part brings the headline: its weight times its reading, a third of that (the tree's share).
  static better(s: HealthScore): Driver[] {
    const third = HealthTrees.all.length, out: Driver[] = [];
    for (const t of s.trees ?? []) {
      const w = HealthTrees.weights(HealthTrees.all.find(d => d.id === t.id)!);
      const asked = t.aspects.filter(a => a.value !== null).length;
      if (t.owner !== null && t.owner !== undefined) {
        out.push({ points: w.owner * t.owner / third, what: 'the owner\'s verdict of play', tree: t.name,
          note: `fun ${t.owner / 10} of 10` });
      }
      if (t.cold) {
        out.push({ points: w.cold * t.cold / third, what: 'cold play', tree: t.name, note: s.cold.rounds.map(r =>
          `${r.kind} ${r.total}`).join(' · ') });
      }
      for (const a of t.aspects.filter(x => x.value && w.feature > 0)) {
        out.push({ points: w.feature * a.value! / asked / third, what: `${a.id} ${a.name}`, tree: t.name,
          note: `${a.met} of ${a.eligible} capabilities represented` });
      }
      if (t.performance) {
        out.push({ points: w.performance * t.performance / third, what: 'performance against its targets', tree: t.name,
          note: `${Math.round(t.performance)} of 100` });
      }
      if (t.acceptance.value) {
        out.push({ points: w.acceptance * t.acceptance.value / third, what: 'acceptance', tree: t.name,
          note: t.acceptance.instruments.filter(i => i.value !== null).map(i => `${i.id} ${i.held}/${i.measures.length}`)
            .join(' · ') });
      }
    }
    return out.sort((a, b) => b.points - a.points);
  }
  // What each cost takes: a tree's aged P1s together, each ratchet above zero, the start; a third of each.
  static worse(s: HealthScore): Driver[] {
    const third = HealthTrees.all.length, out: Driver[] = [];
    for (const t of s.trees ?? []) {
      const aged = s.p1.defects.filter(d => d.tree === t.id && d.cost > 0);
      if (t.capped) {
        out.push({ points: -t.capped / third, what: 'capped by the owner\'s verdict', tree: t.name,
          note: `no better than ${t.owner ?? 0} while play is ${(t.owner ?? 0) / 10} of 10 for fun` });
      }
      if (t.p1) {
        out.push({ points: -t.p1 / third, what: 'P1s over a week old', tree: t.name, note: `${aged.length} rows: `
          + `${aged.slice(0, 4).map(d => d.id).join(', ')}${aged.length > 4 ? ', …' : ''}` });
      }
      for (const r of s.debt.ratchets.filter(x => x.tree === t.id && x.count > 0)) {
        out.push({ points: -HealthScoreModel.owed(r) / third, what: r.name, tree: t.name, note: `${r.count} left` });
      }
      if (t.start) { out.push({ points: -t.start / third, what: 'the start', tree: t.name, note: HealthScoreModel.said(s.start) }); }
    }
    return out.sort((a, b) => a.points - b.points);
  }
  static drivers(title: string, drivers: Driver[], c: boolean): string[] {
    return ['', Tui.bold(title, c), ...drivers.map(d => `  ${`${d.points >= 0 ? '+' : '−'}${this.n(Math.abs(d.points))}`
      .padStart(5)}  ${`${d.what}, ${d.tree}`.padEnd(46)} ${Tui.dim(d.note, c)}`),
    ...drivers.length ? [] : ['  none']];
  }
  // The measures that have a target, each against it; how many more are held by a ratchet alone.
  static performance(rows: PerformanceRow[], c: boolean): string[] {
    const aimed = rows.filter(r => r.target !== null), met = aimed.filter(r => r.status === 'met').length;
    return ['', `${Tui.bold('Performance', c)}  ${Tui.dim(`${met} of ${aimed.length} targets met; ${rows.length
      - aimed.length} more held by a ratchet alone (--full)`, c)}`, ...aimed.map(r => {
      const reading = r.high ?? r.reading ?? 0, share = r.target! / Math.max(reading, 1e-9) * 100;
      return `  ${r.label.replace(/ \(headless ms\)$/, '').slice(0, 52).padEnd(52)} ${PerformanceSynthesis.said(r)
        .padStart(16)}  ${PerformanceSynthesis.target(r).padStart(9)}  ${Tui.meter(Math.min(100, share), c, 10)} `
        + `${r.status === 'met' ? 'met' : r.status.replace(' the target', '')}`;
    })];
  }
  private static v(x: number | null): string { return x === null ? '—' : this.n(x); }
  private static n(x: number): string { return HealthReport.number(Math.round(x * 10) / 10); }
}
