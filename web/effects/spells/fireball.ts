import type { Point } from '../effect-types';
import { FireBurst } from './fire-burst';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import { OverGround, type High } from './over-ground';
import type { Piece } from './piece';

// from, up: where it leaves the hand; to, far: where it bursts, and how far that reaches. held: where the hand has it
// before that, by how far through the gathering it is. lands: when, if somebody else says so (Fireball.lands).
// high: how high the floor is, where it is not all of one height.
export interface Thrown { key: string; from: Point; up: number; to: Point; far: number; lands?: number;
  held?: (part: number) => Held; high?: High | undefined }

// A ball of fire, from the hand that gathers it to the last ember (DR-717). Everything of it is a function of its name
// and how long since, in seconds, and it lasts as long as it has something to leave.
export class Fireball {
  // How long it is gathered, and how many squares a second it goes.
  static readonly times = { gathers: 0.62, pace: 21 } as const;
  static lands({ from, to, lands }: Thrown): number {
    const { gathers, pace } = Fireball.times;
    return lands ?? gathers + Math.max(0.16, Math.hypot(to[0] - from[0], to[1] - from[1]) / pace);
  }
  static at(one: Thrown, t: number): Shown {
    const { gathers } = Fireball.times, lands = Fireball.lands(one);
    if (t < 0) { return F.nothing; }
    return t < gathers ? Fireball.gathered(one, t / gathers) : t < lands
      ? Fireball.flies(one, (t - gathers) / (lands - gathers), t - gathers) : FireBurst.at(one, t - lands);
  }
  // For whoever would have nothing move: the coal in the hand; then the burst as it is at its fullest, which goes by
  // paling; and then what it leaves.
  private static readonly stills = { fire: 0.42, left: 2.6, pales: [0.5, 1.5] } as const;
  static still(one: Thrown, t: number): Shown {
    const { stills: { fire, left, pales: [from, to] } } = Fireball, since = t - Fireball.lands(one);
    if (t < 0) { return F.nothing; }
    const coal = Fireball.gathered(one, 0.99), comes = F.soft(since / 0.25);
    if (since < 0) { return coal; }
    if (comes < 1) { return F.all([F.faint(coal, 1 - comes), F.faint(FireBurst.at(one, fire), comes)]); }
    const gone = F.soft((since - from) / (to - from)), rests = F.soft((since - 5) / 2);
    const here = F.faint(FireBurst.at(one, fire), 1 - gone);
    if (!gone) { return here; }
    const after = rests < 1 ? F.faint(FireBurst.at(one, left), gone * (1 - rests)) : F.nothing;
    return gone === 1 ? after : F.all([after, here]);
  }
  // Sparks are drawn in to the hand, each on a turn of its own, and a coal is kindled there.
  private static gathered({ key, held, from, up }: Thrown, u: number): Shown {
    const hand = held?.(u) ?? { at: from, up }, over: Piece[] = [], grown = F.soft(u), R = 0.05 + 0.15 * grown;
    for (let i = 0; i < 16; i++) {
      const v = (u - F.part(`${key}/draws/${i}`) * 0.62) / 0.38;
      if (v <= 0 || v >= 1) { continue; }
      over.push(F.streak(hand, [Fireball.drawn(i, Math.max(0, v - 0.16)), Fireball.drawn(i, v)],
        { wide: 0.05, heat: 0.45 + 0.5 * v,
        much: Math.min(1, v * 4) }));
    }
    return { under: [], over, among: u < 0.15 ? [] : [F.ball(key, hand, { R, flow: u * 2.2, heat: 0.5 + 0.55 * grown,
      way: [0.15, 1], long: 0.3 + 0.25 * grown, strong: Math.min(1, (u - 0.15) * 5) })],
      lights: [F.light(`${key}/hand`, hand.at, 2.2 + 2.2 * grown, 0.9 * grown)] };
  }
  // Where one of them is, about the hand.
  private static drawn(i: number, v: number): Point {
    const far = 0.95 * (1 - v) ** 1.6, turn = i * 2.39996 + v * 2.6;
    return [Math.cos(turn) * far, Math.sin(turn) * far * 0.8];
  }
  // It leaves slowly and comes fast, a little over the way there, and then down.
  private static along({ from, up, to, high }: Thrown, u: number): Held {
    const v = Math.max(0, u) ** 1.35;
    const at: Point = [from[0] + (to[0] - from[0]) * v, from[1] + (to[1] - from[1]) * v];
    return { at, up: OverGround.more(high, [from, to], v, at) + up + (0.3 - up) * v + 1.1 * v * (1 - v) };
  }
  private static flies(one: Thrown, u: number, since: number): Shown {
    const { key, from } = one, now = Fireball.along(one, u), was = Fireball.along(one, u - 0.05);
    const next = Fireball.along(one, u + 0.01), x = next.at[0] - was.at[0];
    const y = was.at[1] - next.at[1] + next.up - was.up;
    const off = Math.hypot(x, y) || 1, way: Point = [x / off, y / off];
    const long = Math.min(2.8, 0.5 + Math.hypot(now.at[0] - from[0], now.at[1] - from[1]) * 0.8);
    return { under: [], over: Fireball.drops(one, u, way), among: [F.ball(key, now, { R: 0.34, long, way,
      flow: since * 11, heat: 1.35 })], lights: [F.light(`${key}/hand`, now.at, 6.5, 1.5)] };
  }
  // What falls from it as it goes, left where it was and sinking.
  private static drops(one: Thrown, u: number, way: Point): Piece[] {
    const over: Piece[] = [];
    for (let i = 0; i < 14; i++) {
      const left = i / 15, age = (u - left) * 0.55;
      if (age <= 0) { break; }
      const from = Fireball.along(one, left), [m, n] = F.own(`${one.key}/drops/${i}`), a = m / 64 - 0.5;
      const b = n / 64 - 0.5;
      const [was, now] = [Math.max(0, age - 0.035), age].map((s): Point =>
        [a * 2.4 * s + way[0] * s * 2, Math.max(-from.up, b * 2 * s - 4 * s * s)]);
      over.push(F.streak(from, [was!, now!], { wide: 0.045, heat: 0.95 - age * 1.6,
        much: 1 - age * 1.7 }));
    }
    return over;
  }
}
