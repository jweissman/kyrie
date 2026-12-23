import { join } from 'node:path';
import { LastReading } from '../last-reading';
import { PerformanceSynthesis, type Kept } from '../health/performance';
import { QualityBands } from '../quality/bands';
import { Nightly } from './nightly';
import { Recorded } from './recorded';

// One reading as the stats page shows it: its value (and the top of its spread), its target where one is held, the day
// it was recorded and whence; a note beside it (the local machine's, a count of calls).
export interface StatLine { label: string; value: number | null; unit: string; high?: number; target?: number;
  at: string; source: string; note?: string }
export interface StatGroup { title: string; lines: StatLine[]; about?: string }
type Values = Record<string, number>;

// The performance readings every instrument last recorded, grouped as the owner reads them (the start, a turn and its
// parts, the browser, memory): the experience gate's (its CI baseline, else the nightly's readings when fetched, the
// local baseline beside it), the kept readings (scripts/performance/readings.json), and the last reading each
// instrument keeps beside itself (LastReading: the turn's attribution, the screen's parts, the reads census).
export class StatsReadings {
  static readonly quality = 'scripts/quality/baseline.json';
  static readonly kept = 'scripts/performance/readings.json';
  static readonly instruments = { turn: 'scripts/turn-attribution.ts', frame: 'scripts/performance/frame-parts.ts',
    reads: 'scripts/performance/reads-census.ts', screen: 'scripts/screen-parts.ts', gate: 'scripts/quality/quality.ts' };
  // Each gate measure in the page's words, short enough for its column; the gate's own label else.
  static readonly labels: Record<string, string> = { start: 'A new life to its first frame', first: '  to its first act '
    + 'answered', ahead: 'A new life made ahead, to its first frame', aheadFirst: '  made ahead, to its first act', decision: 'A decision (act and legal actions), median', decision95: '  a decision, p95',
  still: 'A turn setting out on no journey, median', still95: '  such a turn, p95', turn: 'A turn of the golden walk, '
    + 'median', leg: 'A journey leg whole, median', leg95: '  a journey leg, p95', page: 'A leg through the page\'s host, '
    + 'median', page95: '  through the page\'s host, p95', case: 'The corpus case\'s six steps (the Book of Faces)',
  case80: '  its eighty watches after', wide: 'Rows whose intent is wider than the four', heap: 'The heap a turn keeps',
  ci: 'Main\'s CI on a push, its longest job' };
  // BRIEF.md §4's targets and the owner's (PerformanceSynthesis.measures), by the gate's measure.
  static target(id: string): number | undefined { return PerformanceSynthesis.measures.find(m => m.id === id)?.target; }
  static unit(id: string): string {
    return PerformanceSynthesis.measures.find(m => m.id === id)?.unit ?? (id === 'wide' ? 'rows' : 'ms');
  }
  // A gate's measure: tonight's (the nightly fetched) where there is one, else CI's baseline, else the local one;
  // beside it the local baseline and the gate's last run kept (quality.last.json).
  static gate(id: string): StatLine | null {
    const base = Recorded.json<Record<'ci' | 'local', Values>>(this.quality), night = Nightly.quality();
    const ci = base?.ci?.[id], local = base?.local?.[id], tonight = night?.values[id];
    if (ci === undefined && local === undefined && tonight === undefined) { return null; }
    const label = this.labels[id] ?? (QualityBands.labels as Record<string, string>)[id] ?? id, unit = this.unit(id);
    const value = tonight ?? ci ?? local!, last = this.lastRun(id);
    const notes = [...local !== undefined && value !== local ? [`local ${this.amount(local, unit)}`] : [],
      ...last ? [`last run ${this.amount(last.value, unit)} (${last.env}, ${last.at})`] : []];
    return { label, value, unit, ...this.target(id) ? { target: this.target(id)! } : {},
      at: tonight !== undefined ? night!.at : Recorded.day(this.quality),
      source: tonight !== undefined ? `the nightly, run ${night!.run}` : ci === undefined
        ? `${this.quality}, local.${id}` : `${this.quality}, ci.${id}`, ...notes.length ? { note: notes.join(', ') } : {} };
  }
  static lastRun(id: string): { value: number; at: string; env: string } | undefined {
    type Kept = Record<string, { value: number; at: string; env: string }>;
    return LastReading.read<Kept>(join(Recorded.root, this.instruments.gate))?.reading[id];
  }
  static gates(ids: string[]): StatLine[] { return ids.map(id => this.gate(id)).filter((l): l is StatLine => !!l); }
  // A reading kept by hand in readings.json, by its id.
  static keptReading(id: string): StatLine | null {
    const k = Recorded.json<{ readings: Kept[] }>(this.kept)?.readings.find(r => r.id === id);
    if (!k) { return null; }
    return { label: k.label, value: k.low, unit: k.unit, ...k.high !== k.low ? { high: k.high } : {},
      ...k.target ? { target: k.target } : {}, at: k.date, source: k.source };
  }
  static keptReadings(ids: string[]): StatLine[] {
    return ids.map(id => this.keptReading(id)).filter((l): l is StatLine => !!l);
  }
  static start(): StatGroup {
    return { title: 'The start', lines: [...this.gates(['start', 'first', 'ahead', 'aheadFirst']),
      ...this.keptReadings(['fresh-start'])] };
  }
  static turn(): StatGroup {
    return { title: 'A turn and its parts', lines: [...this.gates(['decision', 'decision95', 'still', 'still95', 'turn',
      'leg', 'leg95', 'page', 'page95', 'case', 'case80', 'wide']), ...this.attribution(), ...this.screen(),
    ...this.frame(), ...this.reads()] };
  }
  static browser(): StatGroup {
    return { title: 'The browser', lines: this.keptReadings(['settled', 'play-ahead', 'play-drawn', 'play-first-act']),
      about: 'kept by hand in scripts/performance/readings.json when a browser instrument is run' };
  }
  static memory(): StatGroup {
    return { title: 'Memory', lines: [...this.gates(['heap']), ...this.keptReadings(['plateau', 'kept-by-life'])] };
  }
  // The turn's attribution: the golden walk's turn whole, then its largest parts by self time.
  static attribution(): StatLine[] {
    type Turn = { turns: number; turn: number; parts: Values; legs: { n: number; ms: number; stop: number } };
    const kept = LastReading.read<Turn>(join(Recorded.root, this.instruments.turn));
    if (!kept) { return [this.unrecorded('Where a turn goes (the turn\'s attribution)', this.instruments.turn)]; }
    const source = LastReading.named(join(Recorded.root, this.instruments.turn), Recorded.root);
    const at = kept.at.slice(0, 10);
    const r = kept.reading, parts = Object.entries(r.parts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    return [{ label: `A turn, attributed (${r.turns} turns, self time)`, value: r.turn, unit: 'ms', at, source },
      ...parts.map(([p, ms]) => ({ label: `  ${p}`, value: ms, unit: 'ms', at, source,
        note: `${Math.round(100 * ms / r.turn)}% of a turn` })),
      { label: `  a journey leg whole (${r.legs.n} legs)`, value: r.legs.ms, unit: 'ms', at, source,
        note: `${r.legs.stop} ms deciding whether to stop` }];
  }
  // The screen's parts, as the screen-parts instrument keeps them when it does (OR-1362), else frame-parts'.
  static screen(): StatLine[] {
    type Parts = { turns?: number; parts: Record<string, { median?: number; p50?: number; sum?: number }> };
    const kept = LastReading.read<Parts>(join(Recorded.root, this.instruments.screen));
    if (!kept) { return []; }
    const source = LastReading.named(join(Recorded.root, this.instruments.screen), Recorded.root);
    return Object.entries(kept.reading.parts).map(([p, v]) => [p, v.median ?? v.p50 ?? 0] as const)
      .sort((a, b) => b[1] - a[1]).slice(0, 6).map(([p, ms]) => ({ label: `  the screen's ${p}, median`, value: ms,
        unit: 'ms', at: kept.at.slice(0, 10), source }));
  }
  static frame(): StatLine[] {
    type Parts = { turns: number; parts: Record<string, { p50: number; p95: number }> };
    const kept = LastReading.read<Parts>(join(Recorded.root, this.instruments.frame));
    if (!kept) { return [this.unrecorded('The screen\'s parts (frame parts)', this.instruments.frame)]; }
    const source = LastReading.named(join(Recorded.root, this.instruments.frame), Recorded.root);
    const parts = Object.entries(kept.reading.parts).filter(([p]) => p !== 'screen').sort((a, b) => b[1].p95 - a[1].p95);
    const screen = kept.reading.parts.screen;
    return [...screen ? [{ label: `The screen built, median (${kept.reading.turns} turns, inclusive)`, value: screen.p50,
      unit: 'ms', at: kept.at.slice(0, 10), source, note: `p95 ${screen.p95} ms` }] : [],
    ...parts.slice(0, 5).map(([p, v]) => ({ label: `  ${p}, median`, value: v.p50, unit: 'ms',
      at: kept.at.slice(0, 10), source, note: `p95 ${v.p95} ms` }))];
  }
  static reads(): StatLine[] {
    type Counts = { turns: number; rules: number; held: number; retested: number; groundings: number; nothing: number };
    const kept = LastReading.read<Counts>(join(Recorded.root, this.instruments.reads));
    if (!kept) { return [this.unrecorded('The reads census', this.instruments.reads)]; }
    const source = LastReading.named(join(Recorded.root, this.instruments.reads), Recorded.root), r = kept.reading;
    const at = kept.at.slice(0, 10);
    return [{ label: `Rules solved over the walk (${r.turns} turns)`, value: r.rules, unit: '', at, source,
      note: `${r.held} held, ${r.retested} asked again only in part` },
    { label: 'Groundings asked again', value: r.groundings, unit: '', at, source, note: `${r.nothing} gave nothing` }];
  }
  static unrecorded(label: string, script: string): StatLine {
    return { label, value: null, unit: '', at: '', source: `run bun ${script} to record one` };
  }
  static amount(x: number, unit: string): string {
    if (unit === 'ms' && x >= 1000) { return `${(x / 1000).toFixed(2)} s`; }
    const n = Number.isInteger(x) ? x.toLocaleString('en-GB') : String(Math.round(x * 10) / 10);
    return unit ? `${n} ${unit}` : n;
  }
}
