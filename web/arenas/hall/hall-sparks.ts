import type { Point } from 'kyr-cartographer';
import { HallSparks as Rules } from '../../../src/survival/hall-sparks';
import type { Happening } from '../../../src/survival/hall-types';
import type { Thing } from '../arena-painter';

// A spark as the page shows it: where it is, how long it has been there, and whether it is on its way; and, once it
// rests, the thing that it is drawn as, which is the same from then on.
interface Lit { id: number; at: Point; since: number; comes?: true; came?: number; to?: string; rests?: Thing }

// The sparks that the fallen leave, as they are seen: each grows where somebody fell, lies there, and flies to whoever
// plays when the rules say that it comes.
export class HallSparks {
  readonly all = new Map<number, Lit>();
  // Those of them that grow, leap or fly. The rest lie still, seven thousand of them late in a run, and nothing is
  // asked of them in any frame: they are in the order of the rows that they lie in, the furthest from the eye first.
  readonly stirs = new Map<number, Lit>();
  private lies: Lit[] = [];
  private static readonly slow = 5;
  // How long one takes to be as large as it is, in milliseconds.
  private static readonly grows = 180;
  // And to leap out of whoever fell, and be down again.
  private static readonly leaps = 420;
  static rests({ since, comes }: Lit): boolean { return !comes && since >= this.leaps; }
  clear(): void { this.all.clear(); this.stirs.clear(); this.lies = []; }
  told(what: Happening): void {
    if (what.kind === 'leaves') {
      const lit = { id: what.spark, at: what.at, since: 0 };
      this.all.set(what.spark, lit);
      this.stirs.set(what.spark, lit);
    }
    const lit = what.kind === 'comes' && this.all.get(what.spark);
    if (lit && what.kind === 'comes') {
      if (!this.stirs.has(lit.id)) { this.lies.splice(this.place(lit), 1); }
      Object.assign(lit, { comes: true, came: 0, to: what.to, rests: undefined });
      this.stirs.set(what.spark, lit);
    }
  }
  // How high it is: it leaps out of whoever fell, and comes down again.
  static up({ since, comes }: Lit): number {
    const s = Math.min(1, since / this.leaps);
    return 0.18 + (comes ? 0 : 0.75 * 4 * s * (1 - s));
  }
  static size({ since }: Lit): number { return Math.min(1, since / this.grows); }
  // So many milliseconds on, for whoever plays at a place. where: where a foe is that one goes to, while it is
  // up, as one lies again once its foe has fallen; had: it has it; yours: one has
  // come to whoever plays.
  on(ms: number, you: Point, { where, had, yours }: { where(id: string): Point | undefined;
    had(id: string): void; yours(): void }): void {
    const still: Lit[] = [];
    for (const [id, lit] of this.stirs) {
      lit.since += ms;
      if (HallSparks.rests(lit)) { still.push(lit); continue; }
      if (!lit.comes) { continue; }
      const to = lit.to === undefined ? you : where(lit.to);
      if (!to) { [lit.comes, lit.to] = [undefined, undefined]; continue; }
      lit.came = (lit.came ?? 0) + ms / 1000;
      const by = (lit.to === undefined ? Rules.goes(lit.came) : HallSparks.slow) * ms / 1000;
      const [dx, dy] = [to[0] - lit.at[0], to[1] - lit.at[1]], far = Math.hypot(dx, dy);
      if (far <= by + 0.2) {
        this.all.delete(id);
        this.stirs.delete(id);
        if (lit.to === undefined) { yours(); } else { had(lit.to); }
        continue;
      }
      lit.at = [lit.at[0] + dx / far * by, lit.at[1] + dy / far * by];
    }
    this.lays(still);
  }
  private static rows(this: void, a: Lit, b: Lit): number { return a.at[1] - b.at[1] || a.id - b.id; }
  // A few find their places; a whole hall of them, as where a run is taken up, is put in order at once.
  private lays(still: readonly Lit[]): void {
    for (const lit of still) { this.stirs.delete(lit.id); }
    if (still.length > 32) { this.lies = [...this.lies, ...still].sort(HallSparks.rows); return; }
    for (const lit of still) { this.lies.splice(this.place(lit), 0, lit); }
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
