import type { NightRead } from './night-reads';
import { Trend, type Measure } from './trend';

// The nights by their weeks (OR-14099, OR-14102): each measure's middle, least and most over a week's nights, so that
// one night's chance decides nothing, and one week set beside another. A week is named by its Monday. Read by the
// health screen (scripts/health/now.ts) and by the weekly page.
export interface Spread { median: number; least: number; most: number; nights: number }
export interface Week { monday: string; nights: number; values: Record<string, Spread> }
type Read = Pick<Measure, 'id' | 'speed' | 'from'>;
export interface Move { measure: Measure; was: Spread; now: Spread; by: number; better: boolean }

export class Weeks {
  static monday(day: string): string {
    const d = new Date(`${day}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
    return d.toISOString().slice(0, 10);
  }
  static spread(read: readonly number[]): Spread {
    const s = [...read].sort((a, b) => a - b), i = s.length >> 1;
    return { median: s.length % 2 ? s[i]! : (s[i - 1]! + s[i]!) / 2, least: s[0]!, most: s.at(-1)!, nights: s.length };
  }
  // The oldest week first; the speeds as the last night's runner would have read them (Trend.paced).
  static of(nights: readonly NightRead[], measures: readonly Read[] = Trend.groups.flatMap(g => g.rows)): Week[] {
    const rows = measures.map(m => Trend.paced(nights, m));
    const mondays = nights.map(n => this.monday(n.day));
    return [...new Set(mondays)].map(monday => {
      const mine = mondays.flatMap((m, i) => m === monday ? [i] : []);
      const values = measures.flatMap((m, j) => {
        const read = mine.map(i => rows[j]![i]).filter((v): v is number => v !== undefined);
        return read.length ? [[m.id, this.spread(read)] as const] : [];
      });
      return { monday, nights: mine.length, values: Object.fromEntries(values) };
    });
  }
  // What moved from one week to another by a tenth or more, the most first: better or worse by the way written down for
  // it, so that a measure held between two bounds, and inside them, is not among them.
  static moved(was: Week, now: Week): Move[] {
    return Trend.groups.flatMap(g => g.rows).flatMap(measure => {
      const [a, b] = [was.values[measure.id], now.values[measure.id]];
      if (!a || !b || a.median === b.median || Trend.held(measure, b.median)) { return []; }
      const by = a.median ? (b.median - a.median) / Math.abs(a.median) : 1;
      return Math.abs(by) < Trend.least ? []
        : [{ measure, was: a, now: b, by: Math.abs(by), better: (by < 0) === (measure.way === 'down') }];
    }).sort((x, y) => y.by - x.by);
  }
  static amount(m: Pick<Measure, 'speed' | 'unit'>, v: number): string {
    if (m.speed) { return v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${v >= 10 ? Math.round(v) : v.toFixed(1)} ms`; }
    return `${v >= 100 ? Math.round(v) : +v.toFixed(1)}${m.unit ?? ''}`;
  }
  static said({ measure: m, was, now }: Move): string {
    return `${m.told.replace('{now}', this.amount(m, now.median))}, from ${this.amount(m, was.median)}`;
  }
}
