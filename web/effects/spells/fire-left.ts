import type { Point } from '../effect-types';
import { bodies } from './fire-body';
import { FireParts as F } from './fire-parts';
import type { Piece } from './piece';

// What burns on after a fire: small flames in the soot, flames on whoever was in it, and the smoke of both.
export class FireLeft {
  private static readonly flames = [[0, 1], [-1, 0.62], [1, 0.45]] as const;
  // A small fire left in the soot, one of six: one tall flame, and two lesser beside it, which share its foot and go
  // before it. The wind of the burst lays them over, outward, and they come upright as it drops.
  static hearth(key: string, i: number, { to, far, t }: { to: Point; far: number; t: number }): Piece[] {
    const [a, b] = F.own(key), turn = i * 2.39996 + a / 64, off = far * 0.85 * Math.sqrt((i + 0.4) / 6);
    const big = 0.5 + 0.85 * F.part(`${key}/big`), [c, s] = [Math.cos(turn), Math.sin(turn)];
    const lean = 1.5 * Math.exp(-Math.max(0, t - 0.3) * 1.6) + 0.14 * Math.sin(t * 1.7 + b), all: Piece[] = [];
    for (const [side, share] of this.flames) {
      const u = (t - 0.22 - 0.05 * Math.abs(side)) / ((1.5 + b / 32) * (0.6 + 0.4 * share));
      if (u <= 0 || u >= 1) { continue; }
      const strong = Math.min(1, u * 8) * (1 - F.soft((u - 0.45) / 0.55)), R = 0.36 * big * (0.55 + 0.45 * share);
      all.push(this.flame([to[0] + c * off + side * R * 1.15, to[1] + s * off * 0.9 - side * 0.03], { R, strong,
        high: 1.9 * big * share * (0.35 + 0.65 * strong), lean: [lean * c + side * 0.12, lean * s * 0.8],
        own: [a + side * 7, b], flow: t * 2.3 }));
    }
    return all;
  }
  // lean: how far its top is from over its foot.
  private static flame(at: Point, { R, high, strong, lean: [x, y], own, flow }: { R: number; high: number;
    strong: number; lean: Point; own: Point; flow: number }, up = 0): Piece {
    return { of: 'fireBody', at, up, box: [-R * 2.4 + Math.min(0, x), -R * 1.2, R * 2.4 + Math.max(0, x), high * 1.9],
      form: [bodies.flame, R * (0.5 + 0.5 * strong), high, 1], turned: [x, y, 0.5 * (1 - strong), 1.1],
      self: [...own, flow, 1] };
  }
  // Fire upon somebody who was in it: so many squares tall, so long since, and in so many flames.
  static catches(key: string, { at: [x, y], up, tall }: { at: Point; up: number; tall: number }, t: number,
    many = 3): Piece[] {
    const u = t / 1.5;
    if (u <= 0 || u >= 1) { return []; }
    const strong = Math.min(1, u * 7) * (1 - F.soft((u - 0.35) / 0.65));
    return Array.from({ length: many }, (_, n) => {
      const i = many === 1 ? 1 : n, own = F.own(`${key}/${i}`), high = tall * (1.1 - 0.2 * i) * (0.3 + 0.7 * strong);
      return this.flame([x + (i - 1) * tall * 0.17, y + 0.02 + i * 0.01], { R: tall * (0.2 + own[0] / 800), high,
        strong, lean: [0, 0], own, flow: t * 2.9 }, up + tall * 0.12 * (i % 2));
    });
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
