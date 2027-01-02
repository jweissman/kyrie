import type { Point } from '../effect-types';
import { FireParts as F, type Held } from './fire-parts';

// A rope between two places in the air: how thick, as half of it, in squares; how far it sags; when it is flung, in
// seconds; two numbers of its own; whether its far end is made fast to stone, where it frays, and is no knot; and
// whether it lies on the ground as that rises and falls.
export interface Rope { from: Held; to: Held; wide: number; sag: number; flung: number; own: Point; frays: boolean;
  laid?: true }
// A web as it is hung: its knots, and the ropes between them, and from them to the walls and the floor.
// films: the two ropes that each of its films is between, which leave one knot.
export interface Hung { key: string; at: Point; far: number; knots: readonly Held[]; ropes: readonly Rope[];
  films: readonly Pair[] }
export type Pair = readonly [Rope, Rope];
// Ground that is higher here and lower there, with sheer edges. holds: how high over the floor a web can be made fast
// to what stops it that way, from 0, at an edge that goes down; spans: whether a rope can lie between two places, with
// nothing in its way and no edge.
export interface Uneven { holds(way: Point): number; spans(from: Point, to: Point): boolean }
// Where one is hung: about a place, as far as that; on what walls; and on what ground, where it is not even.
interface Hangs { readonly at: Point; readonly far: number; wall(way: Point): number | undefined;
  readonly uneven?: Uneven | undefined }

// How a web is hung: its knots in the air, and its ropes, the same each time for one key and one place.
export class WebHung {
  // wall: how far off there is something to hang it on, that way from the middle, if there is anything near. uneven:
  // of such ground, on which it lies low, and goes up the side of whatever stops it.
  static hung(key: string, how: Hangs): Hung {
    const { at, far, uneven } = how, knots = Array.from({ length: 8 }, (_, i) => this.knot([key, i], how));
    const ropes: Rope[] = [], many = 13, laid = uneven && { laid: true } as const;
    for (let i = 0; i < many; i++) {
      const turn = (i + 0.5 * F.part(`${key}/turn/${i}`)) / many * 2 * Math.PI;
      const end = this.end(`${key}/end/${i}`, [Math.cos(turn), Math.sin(turn)], how);
      for (const knot of this.near(end, knots, uneven).slice(0, i % 2 ? 2 : 1)) {
        ropes.push({ ...this.rope(`${key}/out/${ropes.length}`, knot, end, at), frays: true, ...laid });
      }
    }
    for (const [i, knot] of knots.entries()) {
      for (const other of this.near(knot, knots.slice(i + 1), uneven).slice(0, 2)) {
        ropes.push({ ...this.rope(`${key}/in/${ropes.length}`, knot, other, at), ...laid });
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
  private static knot([key, i]: readonly [string, number], how: Hangs): Held {
    const { at, far, uneven } = how;
    const [a, b] = F.own(`${key}/knot/${i}`), turn = i * 2.4 + a / 90, way: Point = [Math.cos(turn), Math.sin(turn)];
    const near = how.wall(way), out = Math.min(far * (0.14 + 0.6 * Math.sqrt(i / 7)), (near ?? 99) - 0.5);
    // Lower where there is no wall to hang it from, and all but on the ground where that is not even.
    const up = uneven ? 0.08 + b / 64 * 0.3 : 0.5 + b / 64 * (near === undefined ? 0.7 : 1.1);
    return { at: [at[0] + way[0] * out, at[1] + way[1] * out], up };
  }
  // Where one is made fast: high upon a wall, or on the floor.
  private static end(key: string, way: Point, how: Hangs): Held {
    const { at, far, uneven } = how, a = F.part(key), off = how.wall(way), out = off ?? far * (0.78 + 0.24 * a);
    const up = uneven ? (0.6 + 0.4 * a) * uneven.holds(way) : 0.9 + a * 0.9;
    return { at: [at[0] + way[0] * out, at[1] + way[1] * out], up: off === undefined ? 0.02 : Math.max(0.02, up) };
  }
  static off(a: Held, b: Held): number { return Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1], a.up - b.up); }
  // The nearest first. uneven: of those alone that a rope can lie to from there.
  static near(one: Held, all: readonly Held[], uneven?: Uneven): Held[] {
    return all.filter(a => !uneven || uneven.spans(one.at, a.at)).sort((a, b) => this.off(one, a) - this.off(one, b));
  }
  private static rope(key: string, from: Held, to: Held, [x, y]: Point): Rope {
    const own = F.own(key), long = this.off(from, to);
    // Most are thin, and a few are not; and all are longer than the way that they go, and so hang.
    return { from, to, own, wide: 0.095 + (own[0] / 64) ** 2 * 0.1, sag: long * (0.13 + own[1] / 64 * 0.2),
      frays: false,
      flung: Math.hypot(from.at[0] - x, from.at[1] - y) / 22 };
  }
}
