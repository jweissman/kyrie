import type { Effect, Point } from '../effect-types';
import { EffectPlan } from '../effect-plan';
import { bodies } from './fire-body';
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
    return p.of === 'fireSpark' ? { ...p, form: [heat, much * strong, c, d] }
      : p.of === 'mist' ? { ...p, form: [heat, much * strong, c, d] }
      : p.of === 'pool' ? { ...p, form: [heat, much, c, d * strong] }
      : p.of === 'fireJet' || p.of === 'ray' ? { ...p, form: [heat, much, c * strong, d] } : { ...p, self: [a, b, flow, was * strong] };
  }
  static both(a: Shown, b: Shown): Shown {
    return { under: [...a.under, ...b.under], among: [...a.among, ...b.among].sort(FireParts.rows),
      over: [...a.over, ...b.over], lights: [...a.lights, ...b.lights] };
  }
  // The furthest from the eye first.
  static rows(this: void, a: Piece, b: Piece): number { return (a.row ?? a.at[1]) - (b.row ?? b.at[1]); }
  static readonly nothing: Shown = { under: [], among: [], over: [], lights: [] };
}
