import type { Effect, Point } from '../effect-types';
import { EffectPlan } from '../effect-plan';
import { bodies } from './fire-body';
import type { Piece, Pieces } from './piece';

// A ball of fire, from the hand that gathers it to the last ember (DR-717). Everything of it is a function of its name
// and how long since, in seconds, and it lasts as long as it has something to leave.
export interface Thrown { key: string; from: Point; up: number; to: Point; far: number }
export interface Shown extends Pieces { lights: readonly Effect[] }
interface Flung { at: Point; up: number; was: Point; wasUp: number; heat: number }

export class Fireball {
  // How long it is gathered; how many squares a second it goes; how long its fire, its smoke, its embers and its
  // scorch are seen.
  static readonly times = { gathers: 0.62, pace: 21, burns: 2.3, embers: 4.2, scorch: 7 } as const;
  private static readonly weight = 11;
  static lands({ from, to }: Thrown): number {
    const { gathers, pace } = Fireball.times;
    return gathers + Math.max(0.16, Math.hypot(to[0] - from[0], to[1] - from[1]) / pace);
  }
  static at(one: Thrown, t: number): Shown {
    const { gathers } = Fireball.times, lands = Fireball.lands(one);
    if (t < 0) { return { under: [], among: [], over: [], lights: [] }; }
    return t < gathers ? Fireball.gathered(one, t / gathers) : t < lands
      ? Fireball.flies(one, (t - gathers) / (lands - gathers), t - gathers) : Fireball.breaks(one, t - lands);
  }
  private static own(key: string): Point { const [a, b] = EffectPlan.own(key); return [a!, b!]; }
  private static part(key: string): number { return Fireball.own(key)[0] / 64; }
  private static soft(u: number): number { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); }
  private static light(key: string, at: Point, reach: number, bright: number): Effect {
    return { key, at, substance: 'light of fire', shape: 'none', size: 1, reach, bright };
  }
  // Sparks are drawn in to the hand, each on a turn of its own, and a coal is kindled there.
  private static gathered({ key, from, up }: Thrown, u: number): Shown {
    const over: Piece[] = [], grown = Fireball.soft(u);
    for (let i = 0; i < 16; i++) {
      const own = Fireball.part(`${key}/draws/${i}`), from_ = own * 0.62, v = (u - from_) / 0.38;
      if (v <= 0 || v >= 1) { continue; }
      const place = (w: number): Point => {
        const far = 0.95 * (1 - w) ** 1.6, turn = i * 2.39996 + w * 2.6;
        return [Math.cos(turn) * far, Math.sin(turn) * far * 0.8];
      };
      over.push(Fireball.streak(from, up, place(Math.max(0, v - 0.16)), place(v), { wide: 0.05, heat: 0.45 + 0.5 * v,
        much: Math.min(1, v * 4) }));
    }
    const R = 0.05 + 0.15 * grown;
    return { under: [], over, among: u < 0.15 ? [] : [Fireball.ball(key, from, up, { R, flow: u * 2.2, heat: 0.5 + 0.55 * grown,
      way: [0.15, 1], long: 0.3 + 0.25 * grown, strong: Math.min(1, (u - 0.15) * 5) })],
      lights: [Fireball.light(`${key}/hand`, from, 2.2 + 2.2 * grown, 0.9 * grown)] };
  }
  private static ball(key: string, at: Point, up: number, { R, long, way: [x, y], flow, heat, strong = 1, worn = 0 }:
  { R: number; long: number; way: Point; flow: number; heat: number; strong?: number; worn?: number }): Piece {
    const m = R * 3, [a, b] = Fireball.own(key), tail: Point = [-x * long, -y * long];
    return { of: 'fireBody', at, up, box: [Math.min(0, tail[0]) - m, Math.min(0, tail[1]) - m, Math.max(0, tail[0]) + m,
      Math.max(0, tail[1]) + m], form: [bodies.comet, R, long, heat], turned: [x, y, worn, 1.5], self: [a, b, flow, strong] };
  }
  // A streak from one place to another about a point, both in squares of the screen, up being more.
  private static streak(at: Point, up: number, [a, b]: Point, [x, y]: Point,
    { wide, heat, much }: { wide: number; heat: number; much: number }): Piece {
    const off = Math.hypot(x - a, y - b) || 0.001, long = off + wide;
    return { of: 'fireSpark', at: [at[0] + (a + x) / 2, at[1]], up: up + (b + y) / 2, row: at[1] + 0.5,
      box: [-long / 2 - wide, -wide, long / 2 + wide, wide], way: [(x - a) / off, (y - b) / off], form: [heat, much, 0, 0] };
  }
  // It leaves slowly and comes fast, a little over the way there, and then down.
  private static along({ from, up, to }: Thrown, u: number): { at: Point; up: number } {
    const v = u ** 1.35;
    return { at: [from[0] + (to[0] - from[0]) * v, from[1] + (to[1] - from[1]) * v], up: up + (0.3 - up) * v + 1.1 * v * (1 - v) };
  }
  private static flies(one: Thrown, u: number, since: number): Shown {
    const { key } = one, now = Fireball.along(one, u), was = Fireball.along(one, Math.max(0, u - 0.05)), next = Fireball.along(one, u + 0.01);
    const way: [number, number] = [next.at[0] - was.at[0], was.at[1] - next.at[1] + next.up - was.up];
    const off = Math.hypot(...way) || 1, long = Math.min(2.8, 0.5 + Math.hypot(now.at[0] - one.from[0], now.at[1] - one.from[1]) * 0.8);
    const over: Piece[] = [];
    // What falls from it as it goes, left where it was and sinking.
    for (let i = 0; i < 14; i++) {
      const left = i / 15, age = (u - left) * 0.55;
      if (age <= 0) { break; }
      const { at, up } = Fireball.along(one, left), a = Fireball.part(`${key}/drops/${i}`) - 0.5, b = Fireball.own(`${key}/drops/${i}`)[1] / 64 - 0.5;
      const place = (s: number): Point => [a * 2.4 * s + way[0] / off * s * 2, Math.max(-up, b * 2 * s - 4 * s * s)];
      over.push(Fireball.streak(at, up, place(Math.max(0, age - 0.035)), place(age), { wide: 0.045, heat: 0.95 - age * 1.6, much: 1 - age * 1.7 }));
    }
    return { under: [], over, among: [Fireball.ball(key, now.at, now.up, { R: 0.34, long, way: [way[0] / off, way[1] / off],
      flow: since * 11, heat: 1.35 })], lights: [Fireball.light(`${key}/hand`, now.at, 6.5, 1.5)] };
  }
  // Where something flung out is after so long: up, down by its weight, once more up a little, and then it lies.
  private static flung(key: string, age: number, far: number): Flung {
    const [a, b] = Fireball.own(key), turn = a / 64 * 2 * Math.PI, fast = (0.35 + 0.65 * (b / 64)) * far;
    const rise = 3.2 + 4.6 * Fireball.part(`${key}/up`), place = (s: number): { at: Point; up: number } => {
      const { weight } = Fireball, first = (rise + Math.sqrt(rise * rise + 2 * weight * 0.4)) / weight, again = rise * 0.3;
      const on = s < first ? s : first + (1 - Math.exp(-(s - first) * 2.2)) * 0.28, next = s - first;
      return { at: [Math.cos(turn) * fast * on, Math.sin(turn) * fast * on * 0.9],
        up: s < first ? 0.4 + rise * s - weight * s * s / 2 : Math.max(0, again * next - weight * next * next / 2) };
    };
    const now = place(age), was = place(Math.max(0, age - 0.04));
    return { at: now.at, up: now.up, was: was.at, wasUp: was.up, heat: 1 };
  }
  private static breaks({ key, to, far }: Thrown, t: number): Shown {
    const { soft, times: { burns, embers, scorch } } = Fireball, under: Piece[] = [], among: Piece[] = [], over: Piece[] = [];
    const [a, b] = Fireball.own(key), gone = 1 - soft((t - scorch + 2) / 2), live = Math.max(0, 1 - t / embers);
    // The floor: soot, which is there as soon as the fire is over it, and the embers in it.
    under.push({ of: 'fireFloor', at: to, box: [-far * 1.25, -far * 1.25, far * 1.25, far * 1.25], form: [0, far * 1.05, Math.min(1, 1.5 * live), 1.05],
      self: [a, b, t, soft(t / 0.16) * gone] });
    // The air that it drives out along the floor, ahead of itself, thinner the further.
    if (t < 0.5) {
      const u = t / 0.5, out = far * (0.3 + 1.35 * (1 - (1 - u) ** 2.4));
      under.push({ of: 'fireFloor', at: to, box: [-out * 1.4, -out * 1.4, out * 1.4, out * 1.4], form: [1, out, u, 0.75 * (1 - u) ** 1.4],
        turned: [0.9 * (1 - u) ** 2, 0, 0, 0], self: [b, a, t, Math.min(1, t / 0.05)] });
    }
    if (t < burns) { among.push(Fireball.burst(key, to, far, t)); }
    Fireball.lasts(key, to, far, t, among);
    for (let i = 0; i < 64; i++) {
      const own = `${key}/flung/${i}`, long = 0.55 + 1.5 * Fireball.part(`${own}/long`) ** 2, big = i < 12;
      const life = big ? long + 1.1 : long;
      if (t > life) { continue; }
      const f = Fireball.flung(own, t, far * 1.9), heat = 1 - 0.85 * (t / life);
      over.push({ ...Fireball.streak([to[0] + f.at[0], to[1] + f.at[1]], 0, [f.was[0] - f.at[0], f.wasUp - (f.was[1] - f.at[1])], [0, f.up],
        { wide: big ? 0.085 : 0.042, heat, much: Math.min(1, t * 14) * Math.min(1, (life - t) * 2.5) }) });
    }
    // Its light goes up with it, and is red before it is gone.
    const fire = Math.min(1, 0.25 + t * 12) * Math.exp(-Math.max(0, t - 0.15) * 1.35), waver = 1 + 0.08 * Math.sin(t * 17 + a) * Math.min(1, t * 2);
    const lights = [Fireball.light(`${key}/hand`, to, far * 3.4 * (0.6 + 0.4 * fire), 2.6 * fire * waver)];
    for (let i = 0; i < 3; i++) {
      const on = Math.max(0, Math.min(1, (t - 0.3) * 2)) * (1 - soft((t - 1.6 - i * 0.5) / 1.2)), turn = i * 2.1 + b;
      if (on) { lights.push(Fireball.light(`${key}/burns/${i}`, [to[0] + Math.cos(turn) * far * 0.5, to[1] + Math.sin(turn) * far * 0.45], 2.6, 0.55 * on * (1 + 0.12 * Math.sin(t * 9 + i * 2)))); }
    }
    if (live) { lights.push(Fireball.light(`${key}/embers`, to, far * 1.25, 0.34 * live * soft(t / 0.5))); }
    return { under, among, over, lights };
  }
  // Fire upon somebody who was in it: so many squares tall, so long since.
  static catches(key: string, at: Point, up: number, tall: number, t: number): Piece[] {
    const long = 1.5, u = t / long;
    return u <= 0 || u >= 1 ? [] : [0, 1, 2].map((i): Piece => {
      const own = `${key}/${i}`, [a, b] = Fireball.own(own), strong = Math.min(1, u * 7) * (1 - Fireball.soft((u - 0.35) / 0.65));
      const R = tall * (0.2 + 0.08 * (a / 64)), high = tall * (1.1 - 0.2 * i) * (0.3 + 0.7 * strong);
      return { of: 'fireBody', at: [at[0] + (i - 1) * tall * 0.17, at[1] + 0.02 + i * 0.01], up: up + tall * 0.12 * (i % 2), box: [-R * 2.4, -R * 1.2, R * 2.4, high * 1.5],
        form: [bodies.flame, R * (0.45 + 0.55 * strong), high, 1.05], turned: [0, 0, 0.55 * (1 - strong), 1], self: [a, b, t * 2.9, 1] };
    });
  }
  private static burst(key: string, at: Point, far: number, t: number): Piece {
    const [a, b] = Fireball.own(key), { burns } = Fireball.times, R = far * (0.16 + 0.72 * (1 - Math.exp(-t * 12)) + 0.1 * Math.min(1, t));
    const heat = Math.min(1, 0.9 + t * 2) * (1.38 * Math.exp(-Math.max(0, t - 0.1) * 1.9)), up = far * (0.12 + 0.42 * (1 - Math.exp(-t * 1.5)));
    const u = t / burns, worn = Math.max(0, u - 0.14) * 1.35, tall = 0.7 + 0.3 * Math.min(1, t * 1.2);
    return { of: 'fireBody', at, box: [-R * 1.55, -R * 1.15, R * 1.55, up + R * 2.3], form: [bodies.blast, R, 0, heat],
      turned: [0, 0, worn, 1.35 * (1 - Fireball.soft((u - 0.25) / 0.7) * 0.93)], self: [a, b, 0.5 * (1 - Math.exp(-t * 7)) + t * 0.42, 1], stood: [up, tall] };
  }
  // What burns on after it: small flames here and there in the soot, and the smoke that goes up from it.
  private static lasts(key: string, to: Point, far: number, t: number, among: Piece[]): void {
    for (let i = 0; i < 7; i++) {
      const own = `${key}/burns/${i}`, [a, b] = Fireball.own(own), turn = i * 2.39996 + a / 64, out = far * 0.8 * Math.sqrt((i + 0.5) / 7);
      const life = 1.7 + 2 * (b / 64), u = (t - 0.22) / life;
      if (u <= 0 || u >= 1) { continue; }
      const strong = Math.min(1, u * 8) * (1 - Fireball.soft((u - 0.45) / 0.55)), R = 0.34 + 0.24 * (a / 64), long = R * 3.6 * (0.35 + 0.65 * strong);
      among.push({ of: 'fireBody', at: [to[0] + Math.cos(turn) * out, to[1] + Math.sin(turn) * out * 0.9], box: [-R * 2.2, -R * 1.2, R * 2.2, long * 1.5],
        form: [bodies.flame, R * (0.5 + 0.5 * strong), long, 1], turned: [0, 0, 0.5 * (1 - strong), 1.1], self: [a, b, t * 2.3, 1] });
    }
    for (let i = 0; i < 4; i++) {
      const own = `${key}/smokes/${i}`, [a, b] = Fireball.own(own), turn = i * 1.9 + a / 30, out = far * 0.45 * (i ? 1 : 0), u = (t - 0.6 - i * 0.12) / 4;
      if (u <= 0 || u >= 1) { continue; }
      const R = 0.5 + 0.2 * (b / 64), long = 2.4 + 2.2 * Math.min(1, u * 2);
      among.push({ of: 'fireBody', at: [to[0] + Math.cos(turn) * out, to[1] + Math.sin(turn) * out], box: [-R * 3.4, -0.2, R * 3.4, long * 1.1],
        form: [bodies.smoke, R, long, 0], turned: [0, 0, 0.25 + 0.9 * Fireball.soft((u - 0.35) / 0.65), 0.55 * Math.min(1, u * 5)], self: [a, b, t * 0.75, 0.75] });
    }
    among.sort((p, q) => p.at[1] - q.at[1]);
  }
}
