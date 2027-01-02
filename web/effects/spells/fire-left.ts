import type { Point } from '../effect-types';
import { bodies } from './fire-body';
import { FireParts as F } from './fire-parts';
import { Flame } from './flame';
import type { Piece } from './piece';

// What burns on after a fire: small flames in the soot, and smoke.
export class FireLeft {
  // A small fire left in the soot, one of six. The wind of the burst lays it over, outward, and it comes upright as
  // that drops; and then its tongues go out one by one.
  static hearth(key: string, i: number, { to, far, t }: { to: Point; far: number; t: number }): Piece[] {
    const [a, b] = F.own(key), turn = i * 2.39996 + a / 64, off = far * 0.85 * Math.sqrt((i + 0.4) / 6);
    const big = 0.5 + 0.85 * F.part(`${key}/big`), [c, s] = [Math.cos(turn), Math.sin(turn)];
    const u = (t - 0.22) / (1.9 + b / 32), lean = 1.5 * Math.exp(-Math.max(0, t - 0.3) * 1.6) * big;
    if (u <= 0 || u >= 1) { return []; }
    return [Flame.at(key, { at: [to[0] + c * off, to[1] + s * off * 0.9], up: 0 }, { wide: 0.42 * big,
      high: 1.25 * big, strong: Math.min(1, u * 8) * (1 - F.soft((u - 0.4) / 0.6)),
      lean: [lean * c, lean * s * 0.8], t: t + a, sparks: 2 })];
  }
  // A thin smoke that goes up from something burnt, leans away, and is thinner until it is not seen. R: how wide.
  static smokes(key: string, at: Point, t: number, R: number): Piece[] {
    const [a, b] = F.own(key), long = 3.2 + b / 29, u = t / (3.6 + a / 40);
    if (u <= 0 || u >= 1) { return []; }
    const high = long * (0.25 + 0.75 * F.soft(u * 2.2)), lean = 1.1 * (high / long) ** 2;
    return [{ of: 'fireBody', at, box: [-R * 3.4, -0.3, R * 3.4 + lean, high * 1.1], form: [bodies.smoke, R, high, 0],
      turned: [lean, 0, 0.2 + 0.5 * u, 0.75 * Math.min(1, u * 6) * (1 - u) ** 1.3], self: [a, b, t * 0.8, 1] }];
  }
}
