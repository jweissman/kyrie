import type { Point } from '../effect-types';
import { FireParts as F, type Held } from './fire-parts';

// A rope between two places in the air: how thick, as half of it, in squares; how far it sags; when it is flung, in
// seconds; two numbers of its own; and whether its far end is made fast to stone, where it frays, and is no knot.
export interface Rope { from: Held; to: Held; wide: number; sag: number; flung: number; own: Point; frays: boolean }
// A web as it is hung: its knots, and the ropes between them, and from them to the walls and the floor.
// films: the two ropes that each of its films is between, which leave one knot.
export interface Hung { key: string; at: Point; far: number; knots: readonly Held[]; ropes: readonly Rope[];
  films: readonly Pair[] }
export type Pair = readonly [Rope, Rope];
type Wall = (way: Point) => number | undefined;

// How a web is hung: its knots in the air, and its ropes, the same each time for one key and one place.
export class WebHung {
  // wall: how far off there is something to hang it on, that way from the middle, if there is anything near.
  static hung(key: string, at: Point, far: number, wall: Wall): Hung {
    const knots = Array.from({ length: 8 }, (_, i) => this.knot([key, i], at, far, wall));
    const ropes: Rope[] = [], many = 13;
    for (let i = 0; i < many; i++) {
      const turn = (i + 0.5 * F.part(`${key}/turn/${i}`)) / many * 2 * Math.PI;
      const way: Point = [Math.cos(turn), Math.sin(turn)], end = this.end(`${key}/end/${i}`, [at, way], far, wall(way));
      for (const knot of this.near(end, knots).slice(0, i % 2 ? 2 : 1)) {
        ropes.push({ ...this.rope(`${key}/out/${ropes.length}`, knot, end, at), frays: true });
      }
    }
    for (const [i, knot] of knots.entries()) {
      for (const other of this.near(knot, knots.slice(i + 1)).slice(0, 2)) {
        ropes.push(this.rope(`${key}/in/${ropes.length}`, knot, other, at));
      }
    }
    return { key, at, far, knots, ropes, films: knots.flatMap(knot => this.between(ropes, knot)) };
  }
  // Each two ropes of a knot that are next to each other, and go nearly the same way.
  private static between(ropes: readonly Rope[], knot: Held): Pair[] {
    const out = ropes.filter(({ from, to }) => from === knot || to === knot)
      .map(rope => rope.from === knot ? rope : { ...rope, from: knot, to: rope.from })
      .map(rope => ({ rope, turn: Math.atan2(rope.to.at[1] - knot.at[1], rope.to.at[0] - knot.at[0]) }))
      .sort((a, b) => a.turn - b.turn);
    return out.flatMap(({ rope, turn }, i): Pair[] => {
      const next = out[(i + 1) % out.length]!, by = (next.turn - turn + 2 * Math.PI) % (2 * Math.PI);
      return by > 0.1 && by < 1.35 ? [[rope, next.rope]] : [];
    });
  }
  private static knot([key, i]: readonly [string, number], at: Point, far: number, wall: Wall): Held {
    const [a, b] = F.own(`${key}/knot/${i}`), turn = i * 2.4 + a / 90, way: Point = [Math.cos(turn), Math.sin(turn)];
    const near = wall(way), out = Math.min(far * (0.14 + 0.6 * Math.sqrt(i / 7)), (near ?? 99) - 0.5);
    // Lower where there is no wall to hang it from.
    return { at: [at[0] + way[0] * out, at[1] + way[1] * out], up: 0.5 + b / 64 * (near === undefined ? 0.7 : 1.1) };
  }
  // Where one is made fast: high upon a wall, or on the floor.
  private static end(key: string, [at, way]: readonly [Point, Point], far: number, off: number | undefined): Held {
    const a = F.part(key), out = off ?? far * (0.78 + 0.24 * a);
    return { at: [at[0] + way[0] * out, at[1] + way[1] * out], up: off === undefined ? 0.02 : 0.9 + a * 0.9 };
  }
  static off(a: Held, b: Held): number { return Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1], a.up - b.up); }
  static near(one: Held, all: readonly Held[]): Held[] {
    return [...all].sort((a, b) => this.off(one, a) - this.off(one, b));
  }
  private static rope(key: string, from: Held, to: Held, [x, y]: Point): Rope {
    const own = F.own(key), long = this.off(from, to);
    // Most are thin, and a few are not; and all are longer than the way that they go, and so hang.
    return { from, to, own, wide: 0.095 + (own[0] / 64) ** 2 * 0.1, sag: long * (0.13 + own[1] / 64 * 0.2),
      frays: false,
      flung: Math.hypot(from.at[0] - x, from.at[1] - y) / 22 };
  }
}
