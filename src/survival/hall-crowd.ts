import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Target } from './hall-standing';
import type { Body, Ground, Place } from './hall-types';
import { HallWays } from './hall-ways';

// How many foes come on at once (OR-14203): each by the one field of ways, or straight when it is near; and each put
// off whoever it would stand in, so that they press about whoever plays and never pile up.
export class HallCrowd {
  // How near another a body comes, past the width of both; and how near it is before it goes straight, in squares.
  private static readonly close = 0.35;
  private static readonly near = 3;
  // How much of its way one that is thrown still goes in each tick after.
  private static readonly lasts = 0.75;
  // How many times in a tick they are put off one another.
  private static readonly times = 6;
  // How far apart two may be and still be put into one another by it, in squares.
  private static readonly slack = 0.3;
  // How wide one is, from its middle, that gives way to nobody who is less.
  private static readonly heavy = 0.7;
  // How wide such a one makes itself to go through what is too narrow for it, as it stoops in a doorway.
  private static readonly stoops = 0.45;
  // The least that one which is held up presses on, as a part of its pace.
  private static readonly least = 0.2;
  // How far off whoever plays one goes by who is on the way to an image, past the width of both.
  private static readonly past = 0.25;
  // The ways for those who are near, and for those who are further off than so many squares, to whom it is nothing that
  // theirs are half a second old: to find them goes over most of a hall.
  private static readonly off = 14;
  private readonly ways?: { near: HallWays; off: HallWays };
  // How freely each goes: one that is held up by those before it presses on less, and so does not climb into them.
  private readonly free = new WeakMap<Body, number>();
  // Those who stoop now, whom the lighter ones run past.
  private readonly stoop = new WeakSet<Body>();
  constructor(private readonly ground: Ground) {
    const { size } = ground;
    if (size) { this.ways = { near: new HallWays(ground, size, 3), off: new HallWays(ground, size, 15) }; }
  }
  // How far one goes in a tick, with whatever slows it; and whether it goes at all, which one that is held does not.
  private pace({ at, pace, slow = 1, quick = 1, cold = 1, slips = 1 }: Body): number {
    return pace * slow * quick * cold * slips * (this.ground.slows?.(at) ?? 1) / HallClock.ticks;
  }
  private static goes(this: void, { pace, slow = 1, cold = 1 }: Body): boolean { return pace * slow * cold > 0; }
  static large({ round }: Body): boolean { return round >= this.heavy; }
  // One is thrown so many squares one way, at once and ever more slowly; one that is heavy, less far.
  static flings(foe: Body, [x, y]: Place, back: number): void {
    const { lasts, heavy } = this, by = back * (1 - lasts) * (foe.round < heavy ? 1 : 0.3);
    foe.flung = [x * by, y * by];
  }
  private flies(foe: Body, [x, y]: Place): void {
    const to: Place = [foe.at[0] + x, foe.at[1] + y], { lasts } = HallCrowd;
    if (HallSpace.treads(this.ground, foe.at, to)) { foe.at = to; }
    foe.flung = Math.hypot(x, y) < 0.05 ? undefined : [x * lasts, y * lasts];
  }
  // A tick of all who can go, each toward whom it takes for whoever plays, and all by the one field of ways to them.
  comes(all: readonly Body[], you: Target, whom: (foe: Body) => Target): void {
    const { at, round } = you;
    const going = all.filter(HallCrowd.goes);
    if (!going.length) { return; }
    this.ways?.near.lead(at);
    this.ways?.off.lead(at);
    const from = going.map(foe => foe.at);
    for (const foe of going) {
      if (foe.flung) { this.flies(foe, foe.flung); continue; }
      const own = foe.to && foe.to !== 'stays' ? foe.to : foe.heads;
      const to = whom(foe), far = own ? HallSpace.far(foe.at, own)
        : HallSpace.far(foe.at, to.at) - to.round - foe.round - Math.min(HallCrowd.close, (foe.reach ?? 1) / 2);
      if (far <= 0 || foe.to === 'stays') { continue; }
      const by = this.pace(foe) * (foe.quick ? 1 : this.free.get(foe) ?? 1);
      const goal = own ?? (to.image ? this.led(foe, to, you) : this.next(foe, at));
      foe.at = HallSpace.toward(foe.at, goal, Math.min(by, far));
    }
    this.apart(all, { at, round });
    for (const [i, foe] of going.entries()) {
      // Pressed so far into a wall that it would come out of it on the other side, it stays where it was.
      const stood = this.stands(foe);
      foe.at = this.ground.stopped?.(stood) || !HallSpace.treads(this.ground, from[i]!, stood) ? from[i]! : stood;
      if (foe.to === 'stays' || foe.flung) { continue; }
      const went = HallSpace.far(from[i]!, foe.at) / this.pace(foe), was = this.free.get(foe) ?? 1;
      this.free.set(foe, Math.max(HallCrowd.least, Math.min(1, was + (went > was * 0.7 ? 0.15 : -0.15))));
    }
  }
  // Whether the others have pressed one over an edge, which it would never come back from; or so far into a wall that it
  // comes out of it on the other side.
  private pressed(from: Place, to: Place): boolean {
    const { ground, ground: { deep, high } } = this;
    return !!ground.stopped?.(to) || !HallSpace.treads(ground, from, to) || deep?.(to) !== undefined || (!!high && Math.abs(high(to) - high(from)) > 1);
  }
  // Where one can stand who would be where it is. One that is heavy stoops where it does not fit, and so goes through a
  // door and never stands in it for good, with all the others behind it.
  private stands(foe: Body): Place {
    const { at, round } = foe, { heavy, stoops } = HallCrowd, to = this.ground.stood(at, round);
    const fits = round < heavy || HallSpace.far(at, to) < 0.02;
    if (fits) { this.stoop.delete(foe); return to; }
    this.stoop.add(foe);
    return this.ground.stood(at, stoops);
  }
  // Toward an image: straight, where there is nothing between; but round whoever plays, where they are in the way.
  private led(foe: Body, { at: to }: Target, { at, round }: Target): Place {
    const { near, past } = HallCrowd, least = round + foe.round + past;
    const { ground } = this;
    if (HallSpace.far(foe.at, to) > near * 2 || !HallSpace.treads(ground, foe.at, to)) { return this.next(foe, at); }
    if (HallSpace.past(foe.at, to, at) >= least || HallSpace.far(foe.at, to) < HallSpace.far(at, to)) { return to; }
    const [x, y] = HallSpace.way(foe.at, to), side = (foe.at[0] - at[0]) * -y + (foe.at[1] - at[1]) * x < 0 ? -1 : 1;
    const wide = (least + past) * side;
    return [at[0] - y * wide, at[1] + x * wide];
  }
  private next(foe: Body, to: Place): Place {
    const { ways, ground } = this, far = HallSpace.far(foe.at, to);
    if (!ways || (far < HallCrowd.near && HallSpace.treads(ground, foe.at, to))) { return to; }
    const [x, y] = ways[far > HallCrowd.off ? 'off' : 'near'].next(foe.at) ?? to, [dx, dy] = foe.lane ?? [0, 0];
    // One that is held up leaves its lane, or a wall beside the way would keep it there.
    return (this.free.get(foe) ?? 1) < 0.6 ? [x, y] : [x + dx, y + dy];
  }
  // Whoever might stand in one another in this tick, two by two: only those in the same square or the next are looked
  // at.
  private static pairs(all: readonly Body[]): [Body, Body][] {
    const squares = new Map<number, Body[]>(), out: [Body, Body][] = [], { slack } = HallCrowd;
    for (const foe of all) {
      const near = Math.floor(foe.at[0]) * 4096 + Math.floor(foe.at[1]);
      for (const by of [-4097, -4096, -4095, -1, 0, 1, 4095, 4096, 4097]) {
        for (const other of squares.get(near + by) ?? []) {
          const dx = foe.at[0] - other.at[0], dy = foe.at[1] - other.at[1];
          if (dx * dx + dy * dy < (foe.round + other.round + slack) ** 2) { out.push([foe, other]); }
        }
      }
      const here = squares.get(near);
      if (here) { here.push(foe); } else { squares.set(near, [foe]); }
    }
    return out;
  }
  // Whoever stand in one another are put apart, each by half; and out of whoever plays, who is not moved by them.
  private apart(all: readonly Body[], him: Pick<Body, 'at' | 'round'>): void {
    const pairs = HallCrowd.pairs(all);
    for (let i = 0; i < HallCrowd.times; i++) {
      for (const [one, other] of pairs) { if (!this.past(one, other)) { HallCrowd.put(one, other); } }
      for (const foe of all) {
        const least = him.round + foe.round;
        if (HallCrowd.goes(foe) && foe.round < HallCrowd.heavy && HallSpace.far(foe.at, him.at) < least) {
          foe.at = HallSpace.toward(him.at, foe.at, least);
        }
      }
    }
  }
  // Whether one of them stoops and the other is small enough to run past it.
  private past(a: Body, b: Body): boolean {
    const { heavy } = HallCrowd;
    return (this.stoop.has(a) && b.round < heavy) || (this.stoop.has(b) && a.round < heavy);
  }
  // One that never goes anywhere is not put out of its place either.
  private static put(a: Body, b: Body): void {
    const least = a.round + b.round, dx = a.at[0] - b.at[0], dy = a.at[1] - b.at[1];
    if (dx * dx + dy * dy > least * least) { return; }
    const far = HallSpace.far(a.at, b.at), over = least - far;
    if (over <= 0) { return; }
    const off: Place = far > 1e-6 ? [(a.at[0] - b.at[0]) / far, (a.at[1] - b.at[1]) / far] : [1, 0];
    // And one that is heavy is put aside by nobody lighter.
    const { heavy } = HallCrowd, goes = HallCrowd.goes(a) && !(a.round >= heavy && b.round < heavy);
    const comes = HallCrowd.goes(b) && !(b.round >= heavy && a.round < heavy), part = goes && comes ? over / 2 : over;
    if (goes) { a.at = [a.at[0] + off[0] * part, a.at[1] + off[1] * part]; }
    if (comes) { b.at = [b.at[0] - off[0] * part, b.at[1] - off[1] * part]; }
  }
}
