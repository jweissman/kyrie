import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { QualityBands } from '../quality/bands';

// The acceptance component (the owner, 28 November: "it could also include 10% for any similar measurements we have
// already -- I would imagine quantity/quality but also any other large-scale acceptance-like metrics"): each
// instrument's measures read as the instrument itself judges them, never re-timed here, and each instrument's share
// held. The experience gate (scripts/quality) by its bands over tonight's readings; the world gate (scripts/quantity)
// by its own verdicts, its reports aside; the censuses at their contracts (the parity censuses at zero, the Atlas
// census's strict pass). Each instrument belongs to one of the meter's trees (scripts/health/trees.ts). An
// instrument not read tonight is said and left out of the mean, never counted held.
// effort: the work bringing it back would name (a parity census's divergences); one measure re-read, else.
export interface Held { id: string; label: string; holds: boolean; said: string; effort?: number }
export interface Instrument { id: string; name: string; source: string; measures: Held[] }
export interface InstrumentScore extends Instrument { value: number | null; held: number }
export interface AcceptanceScore { value: number | null; instruments: InstrumentScore[] }
interface QuantityRow { id: string; label: string; kind?: string; value: number | null; ok: boolean }

export class Acceptance {
  static readonly quality = 'scripts/quality/baseline.json';
  static readonly kept = 'node_modules/.cache/kyrie-quantity/last.json';
  static readonly parity: { id: string; label: string; path: string; field: string }[] = [
    { id: 'offer-parity', label: 'Offer parity: the clients offer the engine\'s acts', field: 'divergences',
      path: 'doc/architecture/mission-22/offer-parity-baseline.json' },
    { id: 'focus-parity', label: 'Focus parity: the clients agree on focus and questions', field: 'apart',
      path: 'doc/architecture/mission-22/beta/focus-parity-baseline.json' },
  ];
  // Each instrument's share held; the component, their mean, each instrument weighted alike (as the aspects are).
  static score(instruments: Instrument[]): AcceptanceScore {
    const scored = instruments.map(i => {
      const held = i.measures.filter(m => m.holds).length;
      return { ...i, held, value: i.measures.length ? 100 * held / i.measures.length : null };
    });
    const read = scored.flatMap(i => i.value === null ? [] : [i.value]);
    return { value: read.length ? read.reduce((a, b) => a + b, 0) / read.length : null, instruments: scored };
  }
  // The experience gate's readings tonight (QUALITY_READINGS) against its baseline for where it ran, by its own bands;
  // a reading it only reports, and never holds, left out, as the world gate's reports are.
  static ofQuality(readings: Record<string, number | null>, base: Record<string, number>, source: string): Instrument {
    const held = (m: string) => !QualityBands.reported.has(m) || QualityBands.capped[m] !== undefined;
    const measures = Object.entries(readings).filter(([m, v]) => typeof v === 'number' && held(m)).map(([m, v]) => {
      const b = base[m], holds = QualityBands.holds(m, v, b);
      const label = (QualityBands.labels as Record<string, string>)[m] ?? m;
      return { id: m, label, holds, said: b === undefined ? `${v}, no baseline` : `${v} against ≤ `
        + `${this.round(QualityBands.band(m, b))} (baseline ${b})` };
    });
    return { id: 'quality', name: 'The experience gate (scripts/quality)', source, measures };
  }
  // The world gate's verdicts as it wrote them, a report (said, not held) left out.
  static ofQuantity(rows: QuantityRow[], source: string): Instrument {
    const measures = rows.filter(r => r.kind !== 'report' && r.value !== null).map(r => ({ id: r.id, label: r.label,
      holds: r.ok, said: String(r.value) }));
    return { id: 'quantity', name: 'The world gate (scripts/quantity)', source, measures };
  }
  // The parity censuses at their contract, zero (Game's: the clients the same).
  static ofParity(parity: { id: string; label: string; count: number; path: string }[]): Instrument {
    return { id: 'parity', name: 'The parity censuses, at zero', source: 'their kept baselines',
      measures: parity.map(p => ({ id: p.id, label: p.label, holds: p.count === 0, said: `${p.count} kept in ${p.path}`,
        effort: Math.max(1, p.count) })) };
  }
  // The Atlas census's strict pass over the first act (Experience's: every coloured claim grounded), where it ran.
  static ofAtlas(atlas: { passed: boolean; strict: boolean; bare: number; unjustified: number; error?: string } | null):
    Instrument {
    const measures: Held[] = atlas?.strict ? [{ id: 'atlas-strict', holds: atlas.passed,
      label: 'The Atlas census, strict: every claim of the first act grounded', said: atlas.error
        ? `failed: ${atlas.error.slice(0, 80)}` : `${atlas.bare} without a ground, ${atlas.unjustified} unjustified` }]
      : [];
    return { id: 'atlas', name: 'The Atlas census (scripts/atlas-census.ts --strict)', measures,
      source: atlas?.strict ? 'tonight (ATLAS_READINGS)' : 'no reading tonight (ATLAS_READINGS, the nightly\'s health job)' };
  }
  static round(n: number): number { return Math.round(n * 10) / 10; }
  static json(path: string | undefined): unknown {
    return path && existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as unknown : null;
  }
  // What tonight's readings say, where they are; the world gate's last kept reading on this machine besides.
  static read(root: string, env = process.env): Instrument[] {
    const out: Instrument[] = [];
    const quality = this.json(env.QUALITY_READINGS) as Record<string, number | null> | null;
    if (quality) {
      const where = env.CI ? 'ci' : 'local';
      const kept = this.json(join(root, this.quality)) as Record<string, Record<string, number>> | null;
      const base = kept?.[where] ?? {};
      out.push(this.ofQuality(quality, base, `tonight's readings against ${this.quality}, ${where}`));
    } else {
      out.push(this.ofQuality({}, {}, 'no readings tonight (QUALITY_READINGS, the nightly\'s quality job)'));
    }
    const files = env.QUANTITY_READINGS ? env.QUANTITY_READINGS.split(',').filter(Boolean) : [join(root, this.kept)];
    const kept = files.map(f => this.json(f) as { at?: string; rows?: QuantityRow[] } | null).filter(k => !!k?.rows);
    if (kept.length) {
      const at = kept.map(k => k!.at?.slice(0, 10) ?? 'undated').join(', ');
      out.push(this.ofQuantity(kept.flatMap(k => k!.rows!), env.QUANTITY_READINGS ? `tonight's verdicts (${at})`
        : `${this.kept}, the last kept on this machine (${at})`));
    } else {
      out.push(this.ofQuantity([], 'no verdicts tonight (QUANTITY_READINGS) and none kept on this machine'));
    }
    const parity = this.parity.map(p => {
      const value = (this.json(join(root, p.path)) as Record<string, unknown> | null)?.[p.field];
      return { ...p, count: Array.isArray(value) ? value.length : typeof value === 'number' ? value : NaN };
    }).filter(p => Number.isFinite(p.count));
    const atlas = this.json(env.ATLAS_READINGS) as Parameters<typeof Acceptance.ofAtlas>[0];
    out.push(this.ofParity(parity), this.ofAtlas(atlas));
    return out;
  }
}
