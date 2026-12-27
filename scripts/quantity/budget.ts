import { FightBudget, type Cost } from '../fight-budget';
import type { Reading, Readings } from './measures';

// What the reference game's fights cost a first-level company (OR-8129: "Combat is quite trivial"), read by the fight
// budget (scripts/fight-budget.ts) on s0: each band of the oubliette, the woods and the first dungeon's first two
// levels fought to its end by the game's own tactics, as a warrior's, a thief's and a mage's company with Lambert,
// the first dungeon's hire. The DMG's yardstick: a fight at the company's level costs about a quarter of what it has
// for the day; a band that costs under a tenth, however it is fought, is trivial: by the game's own tactics, which
// turn every blow that is gathered, and by a company that only presses Attack (DR-486: a captain who fells whoever
// does not answer him had read as costing nothing, OR-12301). The bosses and the third level are left out: they are
// deadly by design, and said so before they are joined.
export class QuantityBudget {
  static readonly callings = ['warrior', 'thief', 'mage'];
  static readonly depths = new Set(['oubliette', 'woods', 'barrow 1', 'barrow 2']);
  static readonly trials = 12;
  static readonly trivial = 0.1;
  static async run(): Promise<Cost[]> {
    const all = await FightBudget.study(this.callings, [1], this.trials);
    return all.filter(c => this.depths.has(c.depth));
  }
  // The share of those bands that cost a first-level company under a tenth of its hit points, at their median, however
  // they are fought.
  static trivialShare(r: Readings): Reading { return this.under(r, c => Math.max(c.share, c.plain)); }
  // The same for the company that answers every gathered blow: what playing well saves, said and held to nothing.
  static turnedShare(r: Readings): Reading { return this.under(r, c => c.share); }
  private static under(r: Readings, cost: (c: Cost) => number): Reading {
    const b = r.budget;
    if (!b?.length) { return { value: null, note: 'not read' }; }
    const each = Object.fromEntries([...this.depths].map(d => [d, this.share(b.filter(c => c.depth === d), cost)]));
    return { value: this.share(b, cost), each, note: Object.entries(each).map(([k, v]) => `${k} ${v}%`).join(', ') };
  }
  private static share(xs: Cost[], cost: (c: Cost) => number): number {
    return xs.length ? Math.round(100 * xs.filter(c => cost(c) < this.trivial).length / xs.length) : 0;
  }
  // The median share of its hit points a first-level company loses to one of those bands, in percent.
  static cost(r: Readings): Reading {
    const b = r.budget;
    if (!b?.length) { return { value: null, note: 'not read' }; }
    const shares = b.map(c => c.share), each = Object.fromEntries(this.callings.map(k =>
      [k, Math.round(100 * FightBudget.median(b.filter(c => c.calling === k).map(c => c.share)))]));
    // Held over every band, the callings said beside it: two warriors in mail meet the SRD's numbers with ease (wolves
    // at +3 need a 15 against them), which is the SRD's arithmetic, not a fault of the bestiary.
    return { value: Math.round(100 * FightBudget.median(shares)),
      note: Object.entries(each).map(([k, v]) => `${k} ${v}%`).join(', ') };
  }
}
