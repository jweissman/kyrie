import { Glob } from 'bun';
import { QuantityMeasures } from '../quantity/measures';
import { Nightly } from './nightly';
import { Recorded } from './recorded';
import { StatsReadings, type StatGroup, type StatLine } from './readings';
import { Layers } from '../layers';
import { Cycles } from '../cycles';

// The counts the instruments last recorded besides the times: the suite's specs by tier and their kept costs
// (test/timings.json, the lanes, the canary, the quarantine) and CI's minutes; the world gate's ratchets and its last
// verdicts; and the architecture's counts (the layer and cycle edges, the Canon reads by layer and by port, the parity
// and closure ratchets, the marks a client derives for itself), each from the file its instrument writes.
interface Timings { files: Record<string, number> }
interface Lanes { push: { under: number; sentinels: Record<string, string>; away?: Record<string, string> } }
export class StatsCounts {
  static readonly timings = 'test/timings.json';
  // The suite's tiers; a spec is in the first that takes it (StatsCounts.tier).
  static readonly tiers = ['test/small', 'feature pins', 'browser', 'images', 'the rest of test/'];
  static specs(): string[] {
    try { return [...new Glob('test/**/*.test.ts').scanSync(Recorded.root)].sort(); } catch { return []; }
  }
  static tests(): StatGroup {
    const specs = this.specs(), kept = { ...Recorded.json<Timings>(this.timings)?.files,
      ...Recorded.json<Timings>('test/browser-timings.json')?.files };
    const lanes = Recorded.json<Lanes>('test/lanes.json'), held = Object.keys(Recorded.json<{ files: object }>(
      'test/quarantine.json')?.files ?? {}), canary = Recorded.json<{ specs: object[] }>('test/canary.json')?.specs ?? [];
    const at = Recorded.day(this.timings), lines: StatLine[] = [];
    for (const name of this.tiers) {
      const of = specs.filter(s => this.tier(s) === name), ms = of.reduce((n, s) => n + (kept[s] ?? 0), 0);
      lines.push({ label: `Specs in ${name}`, value: of.length, unit: '', at, source: this.timings,
        note: `${this.minutes(ms)} kept CI-minutes, ${of.filter(s => kept[s] === undefined).length} untimed` });
    }
    const push = lanes ? specs.filter(s => this.pushed(s, kept, lanes) && !held.includes(s)
      && !s.endsWith('-browser.test.ts') && !s.endsWith('-images.test.ts')) : [];
    lines.push({ label: 'The push lane', value: push.length, unit: 'files', at, source: 'test/lanes.json',
      note: `${this.minutes(push.reduce((n, s) => n + (kept[s] ?? 0), 0))} kept CI-minutes` },
    { label: 'The world canary', value: canary.length, unit: 'files', at: Recorded.day('test/canary.json'),
      source: 'test/canary.json' },
    { label: 'Quarantined', value: held.length, unit: 'files', at: Recorded.day('test/quarantine.json'),
      source: 'test/quarantine.json' }, ...StatsReadings.gates(['ci']));
    return { title: 'Tests and CI', lines };
  }
  static tier(spec: string): string {
    return spec.startsWith('test/small/') ? 'test/small' : spec.startsWith('test/features/') ? 'feature pins'
      : spec.endsWith('-browser.test.ts') ? 'browser' : spec.endsWith('-images.test.ts') ? 'images' : 'the rest of test/';
  }
  static minutes(ms: number): string { return (ms / 60000).toFixed(ms < 600000 ? 1 : 0); }
  private static pushed(spec: string, kept: Record<string, number>, lanes: Lanes): boolean {
    if (spec in (lanes.push.away ?? {})) { return false; }
    const ms = kept[spec];
    return spec.startsWith('test/small/') || ms === undefined || ms < lanes.push.under || spec in lanes.push.sentinels;
  }
  // The world gate: its ratchets as the baseline holds them, and its last verdicts where the nightly's were fetched
  // or a local run kept them (node_modules/.cache/kyrie-quantity/last.json).
  static world(): StatGroup {
    const path = 'scripts/quantity/baseline.json', at = Recorded.day(path);
    const ratchets = Recorded.json<{ ratchets: Record<string, number> }>(path)?.ratchets ?? {};
    const label = new Map(QuantityMeasures.all.map(m => [m.id, m.label.replace(/^\d+\.\s*/, '')]));
    const lines: StatLine[] = Object.entries(ratchets).map(([id, value]) => ({ label: this.short(label.get(id) ?? id),
      value, unit: '', at, source: `${path}, ratchets.${id}` }));
    const night = Nightly.quantity(), local = Recorded.json<{ at: string; rows: { ok: boolean; label: string }[] }>(
      'node_modules/.cache/kyrie-quantity/last.json');
    const verdicts = night ? { at: night.at, rows: night.rows, source: `the nightly, run ${night.run}` }
      : local ? { at: local.at.slice(0, 10), rows: local.rows, source: 'a local run (the quantity cache)' } : null;
    if (verdicts) {
      const off = verdicts.rows.filter(r => !r.ok);
      lines.unshift({ label: 'Measures that hold', value: verdicts.rows.length - off.length, unit: `of ${verdicts.rows.length}`,
        at: verdicts.at, source: verdicts.source, ...off.length ? { note: `not: ${off.map(r => this.short(r.label, 30))
          .join('; ')}` } : {} });
    }
    return { title: 'The world gate', lines, about: verdicts ? undefined
      : 'its verdicts are the nightly\'s: --fetch reads the last night\'s; the ratchets below are the baseline\'s' };
  }
  static short(text: string, n = 46): string { return text.length > n ? `${text.slice(0, n - 1)}…` : text; }
  // The architecture's counts, each from the baseline its lint or census keeps.
  static architecture(): StatGroup {
    const lines: StatLine[] = [
      this.edges('Wrong-way layer edges', 'layers'),
      this.edges('Edges in folder cycles', 'cycles'),
      this.ledger('Canon reads outside the setting', 'canon-reads'),
      this.ledger('  by the port each should come through', 'canon-ports'),
      this.listed('Focus parity divergences', 'doc/architecture/mission-22/beta/focus-parity-baseline.json', 'apart'),
      this.listed('Offer parity divergences', 'doc/architecture/mission-22/offer-parity-baseline.json', 'divergences'),
      this.listed('Closure-lint findings', 'doc/architecture/mission-22/closure-lint-baseline.json', 'findings', 'kinds'),
      this.summed('Marks a client derives for itself', 'doc/architecture/mission-22/beta/frame-marks.json', 'counts'),
      this.listed('Compound kind uses', 'doc/architecture/mission-22/compound-kinds-baseline.json', ''),
    ].filter((l): l is StatLine => !!l);
    return { title: 'The architecture\'s counts', lines };
  }
  // A count that is a list's length (field '' for a list at the top), with its kinds beside it.
  private static listed(label: string, path: string, field: string, kinds?: string): StatLine | null {
    const read = Recorded.json<Record<string, unknown> | unknown[]>(path);
    const list = Array.isArray(read) ? read : read?.[field];
    if (!Array.isArray(list)) { return null; }
    const by = kinds && !Array.isArray(read) ? read?.[kinds] as Record<string, number> | undefined : undefined;
    return { label, value: list.length, unit: '', at: Recorded.day(path), source: path,
      ...by ? { note: this.parts(by) } : {} };
  }
  private static summed(label: string, path: string, field: string, all = false): StatLine | null {
    const by = Recorded.json<Record<string, Record<string, number>>>(path)?.[field];
    if (!by) { return null; }
    return { label, value: Object.values(by).reduce((n, x) => n + x, 0), unit: '', at: Recorded.day(path), source: path,
      note: this.parts(by, all ? 8 : 3) };
  }
  private static ledger(label: string, prefix: string): StatLine | null {
    const path = 'ratchets.json', rows = Recorded.json<Record<string, { value: number }>>(path);
    if (!rows) { return null; }
    const by = Object.fromEntries(Object.entries(rows).filter(([key]) => key.startsWith(`${prefix}.`))
      .map(([key, entry]) => [key.slice(prefix.length + 1), entry.value]));
    return { label, value: Object.values(by).reduce((sum, value) => sum + value, 0), unit: '',
      at: Recorded.day(path), source: path, note: this.parts(by, 8) };
  }
  private static edges(label: string, prefix: 'layers' | 'cycles'): StatLine | null {
    const path = 'ratchets.json', rows = Recorded.json<Record<string, { value: number }>>(path);
    if (!rows) { return null; }
    const edges = Object.entries(rows).filter(([key, entry]) => key.startsWith(`${prefix}.`) && entry.value === 1)
      .map(([key]) => key.slice(prefix.length + 1));
    const kinds = prefix === 'layers' ? Layers.kinds(edges) : Cycles.kinds(edges);
    return { label, value: edges.length, unit: '', at: Recorded.day(path), source: path, note: this.parts(kinds) };
  }
  private static parts(by: Record<string, number>, n = 3): string {
    return Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(', ');
  }
}
