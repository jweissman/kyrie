import type { Point } from 'kyr-cartographer';
import type { Happening, Harms } from '../../../src/survival/hall-types';
import type { BoltParts } from '../../../src/survival/hall-parts';
import type { High } from '../../effects/spells/over-ground';
import { Bolts, type Left } from '../../effects/spells/bolt';
import { HallArc, type Aloft, type Arc } from './hall-arc';

type Loosed = Extract<Happening, { kind: 'looses' }> & { tick?: number };
// How a bolt ends, once the rules have said so: where; on whom, and what harm it did; and who
// fell by it, and who is thrown by it. last: it is the last still to land of those that were loosed together.
export interface End { at: Point; on?: string; fell: string[]; harms?: Harms[]; last?: boolean;
  flies?: Extract<Happening, { kind: 'flies' }>[] }
// A bolt as the page shows it: the way it goes, and how many squares it has come along that; where that is, and how
// high; which way it is seen to go there, a length of one; and after whom it goes.
// with, parts: by what it was loosed, which is its colour, and its parts, which are its shape (Bolts).
export interface Shown extends Aloft { id: number; with: string; parts: BoltParts;
  arc: Arc; flown: number; way: Point; to?: string; ends?: End;
  // Of those loosed by a hand, the tick at which they were: who flies together is told by it.
  volley?: number;
  // Which it is of those that stand about whoever lets them all go at once.
  round?: number;
  // How many milliseconds since it was loosed; and by what law it flies (Bolts.flown).
  since: number; law: { long: number; lands: number; after: number } }
// One that has broken: where, which way it went, and how many milliseconds since.
// arc, flown: the way that it came, for what is still seen of it there. one: it broke where another just had, and is
// one burst with that.
export type Broken = Pick<Shown, 'id' | 'at' | 'up' | 'way' | 'with' | 'parts'>
  & Partial<Pick<Shown, 'arc' | 'flown' | 'law'>>
  & { since: number; came?: number; one?: boolean };
// Where on somebody a bolt meets them: how high, and how far from the middle of them.
export interface Meets { up: number; round: number }

// The bolts in the air, flown by the frame. The rules say when one is loosed and what came of it; each is seen to come
// there before that is shown.
export class HallBolts {
  all: Shown[] = [];
  broken: Broken[] = [];
  // What stays of some of them, where they ended.
  left: Left[] = [];
  private static readonly pace = 18;
  // How high one flies, and how high it meets a rat; and how high one goes that springs from one foe to the next.
  private static readonly high = { flies: 0.6, springs: 0.9 } as const;
  // To which side each of them swings by turns, and how far, for each square that it has to go and at the most: three
  // that leave a hand together go three ways.
  private static readonly sides = [1, -1, 0.3, -0.5, 0.65] as const;
  // One that finds its way swings far; any other hardly does.
  private static readonly swing = { each: 0.05, seeks: 0.2, most: 1.6 } as const;
  // How far one is sent that goes after nobody, in squares, until the rules say where it stops.
  private static readonly reach = 14;
  // How long one that has broken is kept, in milliseconds.
  private static readonly kept = 500;
  // where: where somebody is, as they are seen; and meets: where on them they are met.
  constructor(private readonly where: (id: string) => Point | undefined,
    private readonly meets: (id: string) => Meets = HallBolts.rat.bind(HallBolts)) {}
  // How high the floor is, where it is not all of one height.
  high?: High | undefined;
  private static rat(): Meets { return { up: 0.2, round: 0.25 }; }
  // from: what it leaves, a hand or the foe that it springs from, and how high that is.
  looses({ bolt: id, to, toward, from, tick, parts, ability }: Loosed,
    { at, up, springs, about }: Aloft & { springs?: boolean; about?: Point }): void {
    const { flies, springs: high } = HallBolts.high, { reach, sides, swing } = HallBolts;
    const seen = to === undefined ? undefined : this.where(to), [x, y] = toward ?? [1, 0];
    const arc: Arc = { from: at, leaves: up, to: seen ?? [at[0] + x * reach, at[1] + y * reach], bend: 0,
      meets: seen ? this.meets(to!).up * (1 + 0.5 * HallBolts.own(id, 7)) : flies, springs: springs ? high : 0,
      high: this.high };
    // One that is sent a way, and not after anybody, goes straight.
    if (seen) { arc.bend = sides[id % sides.length]! * Math.min(swing.most,
      (swing.each + swing.seeks * Math.min(1, parts.seeking)) * HallArc.long(arc)); }
    const round = about && this.all.filter(b => b.volley === tick && b.round !== undefined).length;
    this.all.push({ id, arc, at, up, flown: 0, way: HallArc.way(arc, 0), since: 0, parts, with: ability,
      law: this.law(arc, from, about ? undefined : tick), ...round !== undefined && { round },
      ...to !== undefined && { to }, ...from === undefined && { volley: tick } });
  }
  // Where one of so many is about them, before they go: in one ring, or where they are many in two.
  private ring({ round = 0, volley }: Shown, [x, y]: Point): Point {
    const { far, more, tall } = HallBolts.about;
    const many = this.all.filter(b => b.volley === volley && b.round !== undefined).length;
    const turn = round / many * 2 * Math.PI, off = far + (many > 9 && round % 2 ? more : 0);
    return [x + Math.cos(turn) * off, y + Math.sin(turn) * off * tall];
  }
  private static readonly about = { far: 0.85, more: 0.5, tall: 0.62, up: 0.75 } as const;
  // Those loosed together go one after the other, but for those that go all at once; and one that springs
  // from a foe is at no hand.
  private law(arc: Arc, from?: string, tick?: number): Shown['law'] {
    const long = HallArc.long(arc), { times } = Bolts, { pace, least, told } = HallBolts;
    const last = tick === undefined ? times.stands : this.all.filter(b => b.volley === tick).length * times.after;
    const after = from === undefined ? last : -times.gathers;
    return { long, lands: Math.max(least, long / pace) + told + Math.max(0, after), after };
  }
  // The soonest that one comes there, in seconds, however near that is.
  private static readonly least = 0.16;
  // How much later than the rules have it come there that is told to the page, in seconds, so that none waits there.
  private static readonly told = 0.05;
  clear(): void { [this.all, this.broken, this.left] = [[], [], []]; }
  // One has gone through somebody, and is seen to break there and to go on; of very many at once, only so many.
  passes(id: number, at: Point): void {
    const bolt = this.all.find(b => b.id === id);
    if (!bolt || this.broken.length >= HallBolts.most) { return; }
    this.breaks({ id: -++this.passed, at, up: bolt.up, way: bolt.way, since: 0, with: bolt.with, parts: bolt.parts });
  }
  // One that circled whoever plays has taken a blow, and is seen to break there.
  spent(at: Point, up: number, parts: BoltParts): void {
    this.breaks({ id: -++this.passed, at, up, way: [0, -1], since: 0, with: 'magic_missile', parts });
  }
  stays({ bolt, ability, at, far, lasts }: Extract<Happening, { kind: 'stays' }>): void {
    this.left.push({ key: `bolt/${bolt}/left/${at[0]}`, at: [at[0], at[1]], since: 0, with: ability, far, lasts });
  }
  // Where many land together there is one burst, or nobody could be seen for them.
  private breaks(one: Broken): void {
    const near = Bolts.reaches(one.parts) * 0.7;
    this.broken.push({ ...one, one: this.broken.some(b => !b.one && b.since < 110
      && Bolts.reaches(b.parts) >= Bolts.reaches(one.parts)
      && Math.hypot(b.at[0] - one.at[0], b.at[1] - one.at[1]) < near) });
  }
  private passed = 0;
  private static readonly most = 28;
  // What the rules say of one; nothing where it is not seen.
  ends(id: number, ends: End): End {
    const bolt = this.all.find(b => b.id === id);
    if (bolt) { bolt.ends = ends; }
    return ends;
  }
  // One of a bolt's own numbers, from -1 to 1.
  private static own(id: number, n: number): number { return (id * n * 0.618034 % 1) * 2 - 1; }
  // Where the near side of somebody is for one that comes to them, a little to either side of the middle.
  private near({ id, to, arc: { from: [x, y] } }: Shown, [a, b]: Point): Point {
    const { round } = to === undefined ? { round: 0 } : this.meets(to), far = Math.hypot(a - x, b - y) || 1;
    const [dx, dy] = [(a - x) / far, (b - y) / far], back = Math.min(far, round * 0.75),
      side = HallBolts.own(id, 3) * round * 0.5;
    return [a - dx * back - dy * side, b - dy * back + dx * side];
  }
  // So many milliseconds on. What came of those that have come to their end, and where they did. hand: where the hand
  // is that looses them, which one is at until it goes.
  on(ms: number, hand?: Aloft & { about?: Point }): { ends: End; way: Point; met: Aloft }[] {
    for (const b of this.broken) { b.since += ms; }
    for (const l of this.left) { l.since += ms / 1000; }
    this.left = this.left.filter(l => l.since < l.lasts);
    this.broken = this.broken.filter(b => b.since < HallBolts.kept);
    const over: { ends: End; way: Point; met: Aloft }[] = [];
    for (const bolt of this.all) {
      const { arc, ends, law } = bolt, to = ends?.at ?? (bolt.to !== undefined && this.where(bolt.to));
      bolt.since += ms;
      if (hand && bolt.volley !== undefined && bolt.since / 1000 < Bolts.leaves(law.lands, law.after)) {
        [arc.from, arc.leaves] = bolt.round !== undefined && hand.about
          ? [this.ring(bolt, hand.about), HallBolts.about.up] : [hand.at, hand.up];
      }
      if (to) { arc.to = this.near(bolt, to); }
      const long = HallArc.long(arc);
      bolt.flown = Math.min(long, Bolts.flown(bolt.since / 1000, law));
      const part = long ? bolt.flown / long : 1;
      Object.assign(bolt, HallArc.place(arc, part), { way: HallArc.way(arc, part) });
      if (ends && part >= 1) {
        const { from: [x, y] } = arc, { id, at, up, way, with: by, parts } = bolt;
        over.push({ ends: { ...ends, last: this.alone(bolt) },
          way: long ? [(at[0] - x) / long, (at[1] - y) / long] : way, met: { at, up } });
        this.breaks({ id, at, up, way, with: by, parts, since: 0, arc, flown: bolt.flown, law, came: bolt.since });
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
