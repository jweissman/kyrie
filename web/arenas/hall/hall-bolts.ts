import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';

type Loosed = Extract<Happening, { kind: 'looses' }>;
// How a bolt ends, once the rules have said so: where; on whom, with the harm it did; and who fell by it.
export interface End { at: Point; on?: string; harm: number; fell: string[] }
// A bolt as the page shows it: where it is, and how high; after whom it goes, or which way.
export interface Shown { id: number; at: Point; up: number; to?: string; toward?: Point; ends?: End }

// The bolts in the air, flown by the frame. The rules say when one is loosed and what came of it; each is seen to come
// there before that is shown.
export class HallBolts {
  all: Shown[] = [];
  private static readonly pace = 18;
  private static readonly chest = 0.6;
  // where: where somebody is, as they are seen.
  constructor(private readonly where: (id: string) => Point | undefined) {}
  // from: the hand it leaves, and how high that is.
  looses({ bolt: id, to, toward }: Loosed, { at, up }: { at: Point; up: number }): void {
    this.all.push({ id, at, up, ...to !== undefined && { to }, ...toward && { toward } });
  }
  // What the rules say of one; nothing where it is not seen.
  ends(id: number, ends: End): End {
    const bolt = this.all.find(b => b.id === id);
    if (bolt) { bolt.ends = ends; }
    return ends;
  }
  // So many milliseconds on. What came of those that have come to their end, and which way each was going.
  on(ms: number): { ends: End; way: Point }[] {
    const over: { ends: End; way: Point }[] = [], far = HallBolts.pace * ms / 1000;
    for (const bolt of this.all) {
      const { ends } = bolt, to = ends?.at ?? (bolt.to !== undefined && this.where(bolt.to)) ?? undefined;
      const [dx, dy] = to ? [to[0] - bolt.at[0], to[1] - bolt.at[1]] : bolt.toward ?? [0, 0], off = Math.hypot(dx, dy);
      const by = to ? Math.min(off, far) : far, way: Point = off ? [dx / off, dy / off] : [0, 0];
      bolt.at = [bolt.at[0] + way[0] * by, bolt.at[1] + way[1] * by];
      bolt.up += (HallBolts.chest - bolt.up) * Math.min(1, to && off ? by / off : far / 6);
      if (ends && off - by < 0.01) { over.push({ ends, way }); this.all = this.all.filter(b => b !== bolt); }
    }
    return over;
  }
}
