import type { Effect, Point } from '../effect-types';
import { EffectPlan } from '../effect-plan';
import { bodies } from './fire-body';
import { FireMeets } from './fire-meets';
import type { Box } from '../effect-types';
import type { Four, Piece, Pieces } from './piece';

// What is seen of a spell at a moment, and the lights of it.
export interface Shown extends Pieces { lights: readonly Effect[] }
// Somewhere in the air over the floor.
export interface Held { at: Point; up: number }

// What everything of fire is made from: two numbers that are a thing's own, its light, a streak, a body.
export class FireParts {
  static own(key: string): Point { const [a, b] = EffectPlan.own(key); return [a!, b!]; }
  // One of those, from 0 to 1.
  static part(key: string): number { return FireParts.own(key)[0] / 64; }
  // A number from 0 to 1 of one of very many, by numbers alone: no name is made for it in any frame.
  static drawn(seed: number, one: number, which = 0): number {
    let n = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(one + 1, 0xc2b2ae35) ^ Math.imul(which + 1,
      0x27d4eb2f);
    n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d);
    n = Math.imul(n ^ n >>> 12, 0x297a2d39);
    return ((n ^ n >>> 15) >>> 0) / 4294967296;
  }
  static soft(u: number): number { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); }
  // How far something has come that is quick at first and slower the nearer.
  static nears(t: number, pace: number): number { return 1 - Math.exp(-Math.max(0, t) * pace); }
  static light(key: string, at: Point, reach: number, bright: number): Effect {
    return { key, at, substance: 'light of fire', shape: 'none', size: 1, reach, bright };
  }
  // A streak from one place to another about a point, both in squares of the screen, up being more.
  static streak({ at, up }: Held, [[a, b], [x, y]]: readonly [Point, Point],
    { wide, heat, much }: { wide: number; heat: number; much: number }): Piece {
    const off = Math.hypot(x - a, y - b) || 0.001, long = off + wide;
    return { of: 'fireSpark', at: [at[0] + (a + x) / 2, at[1]], up: up + (b + y) / 2, row: at[1] + 0.5,
      box: [-long / 2 - wide, -wide, long / 2 + wide, wide], way: [(x - a) / off, (y - b) / off],
      form: [heat, much, 0, 0] };
  }
  // A ball of fire and its tail. way: which way it goes on the screen.
  static ball(key: string, { at, up }: Held, { R, long, way: [x, y], flow, heat, strong = 1 }:
  { R: number; long: number; way: Point; flow: number; heat: number; strong?: number }): Piece {
    const m = R * 3, tail: Point = [-x * long, -y * long], box: Box = [Math.min(0, tail[0]) - m,
      Math.min(0, tail[1]) - m, Math.max(0, tail[0]) + m, Math.max(0, tail[1]) + m];
    return { of: 'fireBody', at, up, box, form: [bodies.comet, R, long, heat], turned: [x, y, 0, 1.5],
      self: [...FireParts.own(key), flow, strong] };
  }
  // The same, seen so strongly.
  static faint(shown: Shown, strong: number): Shown {
    const [under, among, over] = [shown.under, shown.among, shown.over].map(all => all.map(p => this.less(p, strong)));
    return { under: under!, among: among!, over: over!,
      lights: shown.lights.map(l => ({ ...l, bright: (l.bright ?? 1) * strong })) };
  }
  private static less(p: Piece, strong: number): Piece {
    const { form: [heat, much, c, d], self: [a, b, flow, was] = [0, 0, 0, 1] as Four } = p;
    return p.of === 'flame' ? { ...p, form: [heat, much, c * strong, d] }
      : p.of === 'fireSpark' ? { ...p, form: [heat, much * strong, c, d] }
      : p.of === 'mist' ? { ...p, form: [heat, much * strong, c, d] }
      : p.of === 'pool' ? { ...p, form: [heat, much, c, d * strong] }
      : p.of === 'fireJet' || p.of === 'ray' ? { ...p, form: [heat, much, c * strong, d] } : { ...p, self: [a, b, flow, was * strong] };
  }
  // What is seen of each of them, in one: put together once, and not anew for each that is added to the rest.
  static all(these: readonly Shown[]): Shown {
    if (these.length === 1) { return these[0]!; }
    const out = { under: [] as Piece[], among: [] as Piece[], over: [] as Piece[], lights: [] as Effect[] };
    for (const { under, among, over, lights } of these) {
      for (const p of under) { out.under.push(p); }
      for (const p of among) { out.among.push(p); }
      for (const p of over) { out.over.push(p); }
      for (const l of lights) { out.lights.push(l); }
    }
    return { ...out, among: [...FireMeets.held(out.among)].sort(FireParts.rows) };
  }
  // The furthest from the eye first.
  static rows(this: void, a: Piece, b: Piece): number { return (a.row ?? a.at[1]) - (b.row ?? b.at[1]); }
  static readonly nothing: Shown = { under: [], among: [], over: [], lights: [] };
}
