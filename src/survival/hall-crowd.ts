import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Body, Ground, Place } from './hall-types';
import { HallWays } from './hall-ways';

// How many foes come on at once (OR-14203): each by the one field of ways, or straight when it is near; and each put
// off whoever it would stand in, so that they press about whoever plays and never pile up.
export class HallCrowd {
  // How near another a body comes, past the width of both; and how near it is before it goes straight, in squares.
  private static readonly close = 0.35;
  private static readonly near = 3;
  // How many times in a tick they are put off one another.
  private static readonly times = 5;
  // The least that one which is held up presses on, as a part of its pace.
  private static readonly least = 0.2;
  private readonly ways?: HallWays;
  // How freely each goes: one that is held up by those before it presses on less, and so does not climb into them.
  private readonly free = new WeakMap<Body, number>();
  constructor(private readonly ground: Ground) {
    if (ground.size) { this.ways = new HallWays(ground, ground.size); }
  }
  // A tick of all who can go, toward somebody.
  comes(all: readonly Body[], { at, round }: Body): void {
    const going = all.filter(f => f.pace);
    if (!going.length) { return; }
    this.ways?.lead(at);
    const from = going.map(foe => foe.at);
    for (const foe of going) {
      const far = HallSpace.far(foe.at, at) - round - foe.round - Math.min(HallCrowd.close, (foe.reach ?? 1) / 2);
      if (far <= 0) { continue; }
      const by = foe.pace / HallClock.ticks * (this.free.get(foe) ?? 1);
      foe.at = HallSpace.toward(foe.at, this.next(foe, at), Math.min(by, far));
    }
    for (let i = 0; i < HallCrowd.times; i++) { this.apart(all, { at, round }); }
    for (const [i, foe] of going.entries()) {
      foe.at = this.ground.stood(foe.at, foe.round);
      const went = HallSpace.far(from[i]!, foe.at) / (foe.pace / HallClock.ticks), was = this.free.get(foe) ?? 1;
      this.free.set(foe, Math.max(HallCrowd.least, Math.min(1, was + (went > was * 0.7 ? 0.15 : -0.15))));
    }
  }
  private next(foe: Body, to: Place): Place {
    const { ways, ground } = this;
    if (!ways || (HallSpace.far(foe.at, to) < HallCrowd.near && ground.clear(foe.at, to))) { return to; }
    const [x, y] = ways.next(foe.at) ?? to, [dx, dy] = foe.lane ?? [0, 0];
    // One that is held up leaves its lane, or a wall beside the way would keep it there.
    return (this.free.get(foe) ?? 1) < 0.6 ? [x, y] : [x + dx, y + dy];
  }
  // Whoever stand in one another are put apart, each by half; and out of whoever plays, who is not moved by them. Only
  // those in the same square or the next are looked at.
  private apart(all: readonly Body[], him: Pick<Body, 'at' | 'round'>): void {
    const squares = new Map<number, Body[]>();
    for (const foe of all) {
      const near = Math.floor(foe.at[0]) * 4096 + Math.floor(foe.at[1]);
      for (const by of [-4097, -4096, -4095, -1, 0, 1, 4095, 4096, 4097]) {
        for (const other of squares.get(near + by) ?? []) { HallCrowd.put(foe, other); }
      }
      const here = squares.get(near);
      if (here) { here.push(foe); } else { squares.set(near, [foe]); }
    }
    for (const foe of all) {
      const least = him.round + foe.round;
      if (foe.pace && HallSpace.far(foe.at, him.at) < least) { foe.at = HallSpace.toward(him.at, foe.at, least); }
    }
  }
  // One that never goes anywhere is not put out of its place either.
  private static put(a: Body, b: Body): void {
    const far = HallSpace.far(a.at, b.at), over = a.round + b.round - far;
    if (over <= 0) { return; }
    const off: Place = far > 1e-6 ? [(a.at[0] - b.at[0]) / far, (a.at[1] - b.at[1]) / far] : [1, 0];
    const part = a.pace && b.pace ? over / 2 : over;
    if (a.pace) { a.at = [a.at[0] + off[0] * part, a.at[1] + off[1] * part]; }
    if (b.pace) { b.at = [b.at[0] - off[0] * part, b.at[1] - off[1] * part]; }
  }
}
