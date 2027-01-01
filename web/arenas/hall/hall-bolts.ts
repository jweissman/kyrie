import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';

type Loosed = Extract<Happening, { kind: 'looses' }>;
// How a bolt ends, once the rules have said so: where; on whom; and who fell by it.
export interface End { at: Point; on?: string; fell: string[] }
// A bolt as the page shows it: where it is, and how high; which way it goes, a length of one, and how many squares it
// has come; after whom it goes, or which way.
export interface Shown { id: number; at: Point; up: number; way: Point; flown: number; to?: string; toward?: Point;
  ends?: End }
// One that has broken: where, and how many milliseconds since.
export type Broken = Pick<Shown, 'id' | 'at' | 'up'> & { since: number };

// The bolts in the air, flown by the frame. The rules say when one is loosed and what came of it; each is seen to come
// there before that is shown.
export class HallBolts {
  all: Shown[] = [];
  broken: Broken[] = [];
  private static readonly pace = 18;
  // How high one flies, and how high it meets a rat.
  private static readonly high = { flies: 0.6, meets: 0.2 } as const;
  // How long one that has broken is kept, in milliseconds.
  private static readonly kept = 500;
  // where: where somebody is, as they are seen.
  constructor(private readonly where: (id: string) => Point | undefined) {}
  // from: the hand it leaves, and how high that is.
  looses({ bolt: id, to, toward }: Loosed, { at, up }: { at: Point; up: number }): void {
    this.all.push({ id, at, up, way: [1, 0], flown: 0, ...to !== undefined && { to }, ...toward && { toward } });
  }
  clear(): void { [this.all, this.broken] = [[], []]; }
  // What the rules say of one; nothing where it is not seen.
  ends(id: number, ends: End): End {
    const bolt = this.all.find(b => b.id === id);
    if (bolt) { bolt.ends = ends; }
    return ends;
  }
  // So many milliseconds on. What came of those that have come to their end.
  on(ms: number): { ends: End; way: Point }[] {
    for (const b of this.broken) { b.since += ms; }
    this.broken = this.broken.filter(b => b.since < HallBolts.kept);
    const over: { ends: End; way: Point }[] = [], far = HallBolts.pace * ms / 1000;
    for (const bolt of this.all) {
      const { ends } = bolt, to = ends?.at ?? (bolt.to !== undefined && this.where(bolt.to)) ?? undefined;
      const [dx, dy] = to ? [to[0] - bolt.at[0], to[1] - bolt.at[1]] : bolt.toward ?? [0, 0], off = Math.hypot(dx, dy);
      const by = to ? Math.min(off, far) : far, way: Point = off ? [dx / off, dy / off] : bolt.way;
      bolt.at = [bolt.at[0] + way[0] * by, bolt.at[1] + way[1] * by];
      [bolt.way, bolt.flown] = [way, bolt.flown + by];
      const high = to ? HallBolts.high.meets : HallBolts.high.flies;
      bolt.up += (high - bolt.up) * Math.min(1, to && off ? by / off : far / 6);
      if (ends && off - by < 0.01) {
        over.push({ ends, way });
        this.broken.push({ id: bolt.id, at: bolt.at, up: bolt.up, since: 0 });
        this.all = this.all.filter(b => b !== bolt);
      }
    }
    return over;
  }
}
