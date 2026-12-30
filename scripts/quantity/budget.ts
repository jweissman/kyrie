import { FightBudget, type Cost } from '../fight-budget';
import { QuantityEarnings } from './earnings';
import type { Reading, Readings } from './measures';

// What the reference game's fights cost a first-level company (OR-8129: "Combat is quite trivial"), read by the fight
// budget (scripts/fight-budget.ts) on the reference country and the four the page begins a life in: each band of the
// oubliette, the woods and the first dungeon's first two levels fought to its end by the game's own tactics, as a
// warrior's, a thief's and a mage's company with the first dungeon's hire. Of s0 alone until 30 December, where two
// bands drawn anew had moved the reading four points (OR-13662).
// The DMG's yardstick: a fight at the company's level costs about a quarter of what it has
// for the day; a band that costs under a tenth, however it is fought, is trivial: by the game's own tactics, which
// turn every blow that is gathered, and by a company that only presses Attack (DR-486: a captain who fells whoever
// does not answer him had read as costing nothing, OR-12301). The bosses and the third level are left out: they are
// deadly by design, and said so before they are joined.
export class QuantityBudget {
  static readonly callings = ['warrior', 'thief', 'mage'];
  static readonly worlds = ['s0', ...QuantityEarnings.seeds];
  static readonly depths = ['oubliette', 'woods', 'the first level', 'the second level'];
  static readonly trials = 12;
  static readonly trivial = 0.1;
  static async run(): Promise<Cost[]> {
    const all: Cost[] = [];
    for (const world of this.worlds) {
      all.push(...await FightBudget.study(this.callings, [1], this.trials, world)); console.error(`fought ${world}`);
    }
    return all.map(c => ({ ...c, depth: this.depth(c.depth) })).filter(c => this.depths.includes(c.depth));
  }
  // Whichever of the deeps lies under a country, by how far down ('mine 2' the second level).
  static depth(said: string): string {
    return / 1$/.test(said) ? 'the first level' : / 2$/.test(said) ? 'the second level' : said;
  }
  // The share of those bands that cost a first-level company under a tenth of its hit points, at their median, however
  // they are fought.
  static trivialShare(r: Readings): Reading { return this.under(r, c => Math.max(c.share, c.plain)); }
  // The same for the company that answers every gathered blow: what playing well saves, said and held to nothing.
  static turnedShare(r: Readings): Reading { return this.under(r, c => c.share); }
  private static under(r: Readings, cost: (c: Cost) => number): Reading {
    const b = r.budget;
    if (!b?.length) { return { value: null, note: 'not read' }; }
    const each = Object.fromEntries(this.depths.map(d => [d, this.share(b.filter(c => c.depth === d), cost)]));
    return { value: this.share(b, cost), each, note: Object.entries(each).map(([k, v]) => `${k} ${v}%`).join(', ') };
  }
  private static share(xs: Cost[], cost: (c: Cost) => number): number {
    return xs.length ? Math.round(100 * xs.filter(c => cost(c) < this.trivial).length / xs.length) : 0;
  }
  // The median share of its hit points one of those bands costs a first-level company, lost or mended in the fight by
  // what is had once until a rest (FightBudget.mended), in percent.
  static cost(r: Readings): Reading {
    const b = r.budget;
    if (!b?.length) { return { value: null, note: 'not read' }; }
    const shares = b.map(c => c.share), each = Object.fromEntries(this.callings.map(k =>
      [k, Math.round(100 * FightBudget.median(b.filter(c => c.calling === k).map(c => c.share)))]));
    // Held over every band, the callings said beside it: two warriors in mail meet the SRD's numbers with ease (wolves
    // at +3 need a 15 against them), which is the SRD's arithmetic, not a fault of the bestiary.
    return { value: Math.round(100 * FightBudget.median(shares)),
      note: [...Object.entries(each), ...[...new Set(b.map(c => c.world))].map(w =>
        [w, Math.round(100 * FightBudget.median(b.filter(c => c.world === w).map(c => c.share)))])]
        .map(([k, v]) => `${k} ${v}%`).join(', ') };
  }
}
