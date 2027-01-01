import type { Point } from 'kyr-cartographer';
import type { Happening, Harms } from '../../../src/survival/hall-types';
import { HallArc, type Aloft, type Arc } from './hall-arc';

type Loosed = Extract<Happening, { kind: 'looses' }> & { tick?: number };
// How a bolt ends, once the rules have said so: where; on whom, and what harm it did; and who
// fell by it, and who is thrown by it. last: it is the last still to land of those that were loosed together.
export interface End { at: Point; on?: string; fell: string[]; harms?: Harms[]; last?: boolean;
  flies?: Extract<Happening, { kind: 'flies' }>[] }
// A bolt as the page shows it: the way it goes, and how many squares it has come along that; where that is, and how
// high; which way it is seen to go there, a length of one; and after whom it goes.
export interface Shown extends Aloft { id: number; arc: Arc; flown: number; way: Point; to?: string; ends?: End;
  // Of those loosed by a hand, the tick at which they were: who flies together is told by it.
  volley?: number }
// One that has broken: where, which way it went, and how many milliseconds since.
export type Broken = Pick<Shown, 'id' | 'at' | 'up' | 'way'> & { since: number };

// The bolts in the air, flown by the frame. The rules say when one is loosed and what came of it; each is seen to come
// there before that is shown.
export class HallBolts {
  all: Shown[] = [];
  broken: Broken[] = [];
  private static readonly pace = 18;
  // How high one flies, and how high it meets a rat; and how high one goes that springs from one foe to the next.
  private static readonly high = { flies: 0.6, meets: 0.2, springs: 0.9 } as const;
  // To which side each of them swings by turns, and how far, for each square that it has to go and at the most: three
  // that leave a hand together go three ways.
  private static readonly sides = [1, -1, 0.3, -0.5, 0.65] as const;
  private static readonly swing = { each: 0.26, most: 1.5 } as const;
  // How far one is sent that goes after nobody, in squares, until the rules say where it stops.
  private static readonly reach = 14;
  // How long one that has broken is kept, in milliseconds.
  private static readonly kept = 500;
  // where: where somebody is, as they are seen.
  constructor(private readonly where: (id: string) => Point | undefined) {}
  // from: what it leaves, a hand or the foe that it springs from, and how high that is.
  looses({ bolt: id, to, toward, from, tick }: Loosed, { at, up, springs }: Aloft & { springs?: boolean }): void {
    const { flies, meets, springs: high } = HallBolts.high, { reach, sides, swing } = HallBolts;
    const after = to === undefined ? undefined : this.where(to), [x, y] = toward ?? [1, 0];
    const end: Point = after ?? [at[0] + x * reach, at[1] + y * reach];
    const arc: Arc = { from: at, leaves: up, to: end, meets: after ? meets : flies, bend: 0,
      springs: springs ? high : 0 };
    // One that is sent a way, and not after anybody, goes straight.
    if (after) { arc.bend = sides[id % sides.length]! * Math.min(swing.most, swing.each * HallArc.long(arc)); }
    this.all.push({ id, arc, at, up, flown: 0, way: HallArc.way(arc, 0), ...to !== undefined && { to },
      ...from === undefined && { volley: tick } });
  }
  clear(): void { [this.all, this.broken] = [[], []]; }
  // One has gone through somebody, and is seen to break there and to go on; of very many at once, only so many.
  passes(id: number, at: Point): void {
    const bolt = this.all.find(b => b.id === id);
    if (!bolt || this.broken.length >= HallBolts.most) { return; }
    this.broken.push({ id: -++this.passed, at, up: HallBolts.high.meets, way: bolt.way, since: 0 });
  }
  private passed = 0;
  private static readonly most = 28;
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
      const { arc, ends } = bolt, to = ends?.at ?? (bolt.to !== undefined && this.where(bolt.to));
      if (to) { arc.to = to; }
      const long = HallArc.long(arc);
      bolt.flown = Math.min(long, bolt.flown + far);
      const part = long ? bolt.flown / long : 1;
      Object.assign(bolt, HallArc.place(arc, part), { way: HallArc.way(arc, part) });
      if (ends && part >= 1) {
        const { from: [x, y] } = arc, { id, at, up, way } = bolt;
        over.push({ ends: { ...ends, last: this.alone(bolt) },
          way: long ? [(at[0] - x) / long, (at[1] - y) / long] : way });
        this.broken.push({ id, at, up, way, since: 0 });
      }
    }
    if (over.length) { this.all = this.all.filter(b => !b.ends || !this.broken.some(c => c.id === b.id)); }
    return over;
  }
  private alone({ id, volley }: Shown): boolean {
    return volley !== undefined && !this.all.some(b => b.volley === volley && b.id !== id
      && !this.broken.some(c => c.id === b.id));
  }
}
