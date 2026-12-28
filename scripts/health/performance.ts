import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { QualityBands } from '../quality/bands';
import { LastNight } from './last-night';
import type { Reading } from './page';

// The performance synthesis (the owner, 28 November: "maybe you could take a cycle through synthesizing our performance
// numbers too"): every performance measure the project holds, each with its target, its reading and whence the reading
// came. The experience gate's (scripts/quality), read tonight where the nightly gives its readings, else the CI
// baseline kept from a night's; BRIEF.md §4's targets where it states one, else the gate's ratchet alone; and what the
// performance instruments printed and a builder kept (scripts/performance/readings.json: the fresh start, the walked
// lives' plateau, an act settled in the browser), a browser's by main's last run where one is taken in
// (scripts/health/last-night.ts). Only the start is charged to the headline (HealthScoreModel.start).
export interface Kept { id: string; label: string; unit: string; low: number; high: number; target?: number;
  date: string; source: string }
export interface PerformanceRow { id: string; label: string; target: number | null; unit: string;
  reading: number | null; high?: number; status: string; source: string;
  // When a reading was made (scripts/performance/readings.json, main's last runs); none for the gate's read tonight.
  date?: string;
  // No reading of main's at all: the gate's kept band stands in for one.
  band?: true }

// The gate's numbers of one night, its day, and how it is said.
interface Tonight { numbers: Record<string, number>; said: string; date: string }
export class PerformanceSynthesis {
  static readonly kept = 'scripts/performance/readings.json';
  static readonly quality = 'scripts/quality/baseline.json';
  // The gate's measures, each with what it is owed where it is owed anything (QualityBands.owed: BRIEF.md §4's targets,
  // and the owner's for the start's).
  static readonly measures: { id: string; target?: number; unit: string }[] = [
    ...['start', 'first', 'atOnce', 'decision', 'decision95', 'still', 'still95', 'turn', 'leg', 'leg95', 'page',
      'page95'].map(id => ({ id, unit: 'ms', ...QualityBands.owed[id] ? { target: QualityBands.owed[id] } : {} })),
    { id: 'heap', unit: 'KB' }, { id: 'ci', unit: 'min' },
  ];
  static json(path: string | undefined): unknown {
    return path && existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as unknown : null;
  }
  // Where a reading stands against its target: met, or how many times it; with no target, held by its ratchet.
  // gate: the measure the gate holds it by, with that one's kept baseline and its reading tonight, none where there is
  // none (the baseline itself holds nothing): itself, or, of a turn's milliseconds, the same over the reckoning beside
  // it (QualityBands.steady).
  static status(reading: number | null, target: number | null, gate?: { m: string; base?: number; tonight?: number }):
    string {
    if (reading === null) { return 'no reading'; }
    if (target === null) {
      return !gate ? 'no target' : gate.tonight === undefined || gate.base === undefined ? 'no target; its ratchet'
        : QualityBands.holds(gate.m, gate.tonight, gate.base) ? 'no target; its ratchet holds' : 'no target; ratchet broken';
    }
    return reading <= target ? 'met' : `${this.times(reading / target)}× the target`;
  }
  static times(x: number): string { return x >= 10 ? String(Math.round(x)) : x.toFixed(1); }
  // The health page's last reading of the gate's numbers (doc/architecture/health.json, written by the nightly), while
  // it is fresh: what a local reading takes before the kept band (OR-9223: the band's start read 4.73 s where the
  // nightly of 16 December had read 3.04 s). None where it is stale or keeps no numbers.
  static readonly health = 'doc/architecture/health.json';
  static night(root: string, now = Date.now()): Tonight | null {
    const page = this.paged(root, now), { gate } = LastNight.read(root);
    if (!gate || (page && page.date > gate.day)) { return page; }
    return { numbers: gate.numbers, said: `the experience gate on ${gate.day} (nightly run ${gate.run})`, date: gate.day };
  }
  private static paged(root: string, now: number): Tonight | null {
    const r = (this.json(join(root, this.health)) as { readings?: Record<string, Reading> } | null)?.readings
      ?.performance;
    if (!r?.numbers || (now - Date.parse(r.at)) / 86_400_000 > r.fresh) { return null; }
    const run = r.from.replace(/^experience gate, /, '');
    return { numbers: r.numbers, said: `the experience gate on ${r.at.slice(0, 10)} (${run})`, date: r.at.slice(0, 10) };
  }
  static rows(root: string, env = process.env, at = Date.now()): PerformanceRow[] {
    const read = this.json(env.QUALITY_READINGS) as Record<string, number | null> | null;
    const night = read ? null : this.night(root, at), tonight = read ?? night?.numbers ?? null;
    const base = (this.json(join(root, this.quality)) as Record<string, Record<string, number>> | null)?.ci ?? {};
    const gate = this.measures.flatMap(m => {
      const now = tonight?.[m.id], reading = typeof now === 'number' ? now : base[m.id] ?? null;
      if (reading === null) { return []; }
      const label = (QualityBands.labels as Record<string, string>)[m.id] ?? m.id, target = m.target ?? null;
      const held = (QualityBands.steady as Record<string, string>)[m.id] ?? m.id;
      const gate = { m: held, base: base[held], tonight: tonight?.[held] ?? undefined };
      return [{ id: m.id, label, target, unit: m.unit, reading, status: this.status(reading, target, gate),
        source: typeof now !== 'number' ? `${this.quality}, ci.${m.id}` : night ? night.said
          : 'the experience gate tonight', ...typeof now !== 'number' ? { band: true as const }
          : night ? { date: night.date } : {} }];
    });
    const { speeds } = LastNight.read(root);
    const kept = ((this.json(join(root, this.kept)) as { readings?: Kept[] } | null)?.readings ?? []).map(k => {
      const s = speeds[k.id];
      return s ? { ...k, low: s.low, high: s.high, date: s.day, source: `main's run ${s.run}` } : k;
    });
    return [...gate, ...kept.map(k => ({ id: k.id, label: k.label, target: k.target ?? null, unit: k.unit,
      reading: k.low, ...k.high !== k.low ? { high: k.high } : {}, status: this.status(k.high, k.target ?? null),
      source: `${k.source}, ${k.date}`, date: k.date }))];
  }
  static amount(x: number, unit: string): string {
    return unit === 'ms' && x >= 1000 ? `${Math.round(x / 10) / 100} s` : `${x} ${unit}`;
  }
  static said(r: PerformanceRow): string {
    if (r.reading === null) { return '—'; }
    return r.high === undefined ? this.amount(r.reading, r.unit)
      : `${this.amount(r.reading, r.unit)} to ${this.amount(r.high, r.unit)}`;
  }
  static target(r: PerformanceRow): string { return r.target === null ? '—' : `< ${this.amount(r.target, r.unit)}`; }
}
