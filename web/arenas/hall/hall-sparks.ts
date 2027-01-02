import type { Point } from 'kyr-cartographer';
import { HallSparks as Rules } from '../../../src/survival/hall-sparks';
import type { Happening } from '../../../src/survival/hall-types';
import type { Thing } from '../arena-painter';
import { SparkHeaps } from './spark-heaps';

// A piece of gold as the page shows it: where it is, how long it has been there, and whether it is on its way; which
// sparks are in it, as those that lie close together are one larger piece; and, once it rests, the thing that it is
// drawn as, the same for as long as it is worth the same. into: the piece that it leaps to, and will be one with.
interface Lit { id: number; at: Point; since: number; has: Set<number>; comes?: true; came?: number; to?: string;
  into?: Lit; rests?: Thing }

// The sparks that the fallen leave, as they are seen: each grows where somebody fell, lies there, and flies to whoever
// plays when the rules say that it comes. The rules know each by itself, and nothing of the pieces that they are in.
export class HallSparks {
  private many = 0;
  // By the number of each spark: the piece that it is in.
  readonly all = new Map<number, Lit>();
  // Those of them that grow, leap or fly. The rest lie still, a thousand of them late in a run, and nothing is asked of
  // them in any frame: they are in the order of the rows that they lie in, the furthest from the eye first.
  readonly stirs = new Set<Lit>();
  private lies: Lit[] = [];
  private readonly heaps = new SparkHeaps<Lit>();
  set high(high: ((at: Point) => number) | undefined) { this.heaps.high = high; }
  private static readonly slow = 5;
  // How long one takes to be as large as it is, in milliseconds.
  private static readonly grows = 180;
  // And to leap out of whoever fell, and be down again.
  private static readonly leaps = 420;
  // How many times as large one is at the most, however much it is worth; and how soon after one another, in seconds,
  // and how near those set out that fly as one.
  private static readonly is = { most: 2.3, soon: 0.12, near: 0.5 } as const;
  static rests({ since, comes }: Lit): boolean { return !comes && since >= this.leaps; }
  clear(): void { this.all.clear(); this.stirs.clear(); this.heaps.clear(); this.lies = []; }
  told(what: Happening): void {
    if (what.kind === 'leaves') {
      const into = this.heaps.by(what.at), lit = this.made(what.spark, { at: what.at, since: 0, ...into && { into } });
      if (!into) { this.heaps.adds(lit); }
    }
    if (what.kind === 'comes' && this.all.has(what.spark)) { this.sets(what.spark, what.to); }
  }
  private made(spark: number, how: Omit<Lit, 'id' | 'has'>): Lit {
    const lit = { id: this.many++, has: new Set([spark]), ...how };
    this.all.set(spark, lit);
    this.stirs.add(lit);
    return lit;
  }
  // One sets out, by itself, or with those that set out from there just now.
  private sets(spark: number, to?: string): void {
    const { at, since } = this.leaves(spark), { soon, near } = HallSparks.is;
    for (const one of this.stirs) {
      if (one.comes && one.to === to && one.came! < soon && Math.hypot(one.at[0] - at[0], one.at[1] - at[1]) < near) {
        this.joins([spark], one);
        return;
      }
    }
    this.made(spark, { at, since, comes: true, came: 0, ...to !== undefined && { to } });
  }
  private joins(sparks: Iterable<number>, into: Lit): void {
    into.rests = undefined;
    for (const spark of sparks) { into.has.add(spark); this.all.set(spark, into); }
  }
  // It is taken out of the piece that it was in, which is the less for it.
  private leaves(spark: number): Lit {
    const lit = this.all.get(spark)!;
    lit.rests = undefined;
    lit.has.delete(spark);
    if (lit.has.size) { return lit; }
    if (!this.stirs.delete(lit)) { this.lies.splice(this.place(lit), 1); }
    this.heaps.takes(lit);
    return lit;
  }
  // How high it is: it leaps out of whoever fell, and comes down again.
  static up({ since, comes }: Lit): number {
    const s = Math.min(1, since / this.leaps);
    return 0.18 + (comes ? 0 : 0.75 * 4 * s * (1 - s));
  }
  // Larger by what it is worth, as anything solid is that is so much heavier.
  static size({ since, has }: Lit): number {
    return Math.min(1, since / this.grows) * Math.min(this.is.most, Math.cbrt(has.size));
  }
  // So many milliseconds on, for whoever plays at a place. where: where a foe is that one goes to, while it is
  // up, as one lies again once its foe has fallen; had: it has it; yours: one has
  // come to whoever plays.
  on(ms: number, you: Point, { where, had, yours }: { where(id: string): Point | undefined;
    had(id: string): void; yours(): void }): void {
    const still: Lit[] = [];
    for (const lit of this.stirs) {
      lit.since += ms;
      if (HallSparks.rests(lit)) { still.push(lit); continue; }
      if (!lit.comes) { if (lit.into) { HallSparks.nears(lit, lit.into, ms); } continue; }
      const to = lit.to === undefined ? you : where(lit.to);
      if (!to) { [lit.comes, lit.to] = [undefined, undefined]; continue; }
      lit.came = (lit.came ?? 0) + ms / 1000;
      const by = (lit.to === undefined ? Rules.goes(lit.came) : HallSparks.slow) * ms / 1000;
      const [dx, dy] = [to[0] - lit.at[0], to[1] - lit.at[1]], far = Math.hypot(dx, dy);
      if (far <= by + 0.2) {
        this.stirs.delete(lit);
        for (const spark of lit.has) {
          this.all.delete(spark);
          if (lit.to === undefined) { yours(); } else { had(lit.to); }
        }
        continue;
      }
      lit.at = [lit.at[0] + dx / far * by, lit.at[1] + dy / far * by];
    }
    this.lays(still);
  }
  private static rows(this: void, a: Lit, b: Lit): number { return a.at[1] - b.at[1] || a.id - b.id; }
  // It is over the piece that it will be one with by the time that it is down.
  private static nears(lit: Lit, { at: [x, y] }: Lit, ms: number): void {
    const part = Math.min(1, ms / Math.max(ms, this.leaps - lit.since + ms)), [a, b] = lit.at;
    lit.at = [a + (x - a) * part, b + (y - b) * part];
  }
  // Each that is down is one with what lies there, or lies there itself. A few find their places; a whole hall of them,
  // as where a run is taken up, is put in order at once.
  private lays(still: readonly Lit[]): void {
    const down = still.filter(lit => this.lands(lit));
    if (down.length > 32) { this.lies = [...this.lies, ...down].sort(HallSparks.rows); return; }
    for (const lit of down) { this.lies.splice(this.place(lit), 0, lit); }
  }
  private lands(lit: Lit): boolean {
    const by = this.heaps.by(lit.at);
    this.stirs.delete(lit);
    if (by === lit) { return true; }
    if (by) { this.joins(lit.has, by); return false; }
    lit.into = undefined;
    this.heaps.adds(lit);
    return true;
  }
  // Where among those that lie still one is, or would be.
  private place(lit: Lit): number { return this.past(one => HallSparks.rows(one, lit) < 0); }
  private past(before: (one: Lit) => boolean): number {
    const { lies } = this;
    let [from, to] = [0, lies.length];
    while (from < to) {
      const mid = (from + to) >> 1;
      if (before(lies[mid]!)) { from = mid + 1; } else { to = mid; }
    }
    return from;
  }
  // Those that lie still in a part of the floor, in the order of their rows.
  lying([l, t]: Point, [r, b]: Point): Lit[] {
    const { lies } = this, out: Lit[] = [];
    for (let i = this.past(one => one.at[1] < t); i < lies.length && lies[i]!.at[1] <= b; i++) {
      const lit = lies[i]!, x = lit.at[0];
      if (x >= l && x <= r) { out.push(lit); }
    }
    return out;
  }
}
