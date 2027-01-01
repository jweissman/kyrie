import type { Overhead } from '../arenas/arena-types';
import type { Blocks } from './blocks';
import type { Point } from './effect-types';
import { GlCard, type Kept } from './gl-card';
import { standing } from './hall-shader';
import type { Hall } from './hall-things';
import { type Pool, Pools } from './pools';
import { thrown } from './thrown-shader';
import { Triangles } from './triangles';

// One corner of it: a place as it is drawn; the row of the floor where its light is read, and how far off it is; how
// strong it is; and where in the net.
interface Corner { at: Point; row: number; deep: number; strong: number; net: Point }
// What of an arena it falls on, and how far off a place on its floor is, by how far down; the floor itself is so far.
interface Falls { water: readonly Pool[]; overhead: readonly Overhead[]; blocks: Blocks; deep: (y: number) => number;
  far: number }

// The net of light beyond the water (OR-14215): on the stones of its rim, on the near side of whatever stands not far
// beyond it, and through the leaves of a tree on the floor beneath. All of it is told to the card once.
export class ThrownLight {
  // How far over the floor the light goes from the edge of the water, and how far to what stands up in it, in squares.
  private static readonly goes = { rim: 1.9, up: 16 } as const;
  // How large the parts are that the floor under a tree is told in, and how far within its line the light is whole.
  private static readonly spread = { side: 3, whole: 7 } as const;
  // The colour of each, and how much of the fires' light it has: the water has the sky's, and the leaves let more
  // through of the yellow.
  private static readonly water = [0.36, 0.42, 0.55, 0.5];
  private static readonly leaves = [0.52, 0.5, 0.34, 0];
  private readonly up: Kept;
  private readonly down: Kept;
  constructor(private readonly card: GlCard, falls: Falls) {
    const { water, overhead } = falls;
    this.up = this.kept(water.flatMap(p => [...ThrownLight.rim(p, falls), ...ThrownLight.sides(p, falls)]), 0);
    this.down = this.kept(overhead.flatMap(o => ThrownLight.beneath(o.beneath, falls)), 1);
  }
  private kept(all: readonly Corner[], leaves: number): Kept {
    return this.card.keep(all.flatMap(({ at, row, deep, strong, net }) =>
      [...at, row, deep, strong, ...net, leaves, ...Array<number>(12).fill(0)]));
  }
  // Out from the edge of the water, all the way round, less and less.
  private static rim({ at }: Pool, { far }: Falls): Corner[] {
    const { rim } = ThrownLight.goes, middle = ThrownLight.middle(at);
    return ThrownLight.band(at, at.map(p => ThrownLight.from(middle, p, rim)), [0.8, 0])
      .map(([p, strong]) => ({ at: p, row: p[1], deep: far, strong, net: p }));
  }
  // The side toward us of what stands beyond it. Its light comes off the water before it, and is the less the further.
  private static sides(pool: Pool, { blocks, deep }: Falls): Corner[] {
    const [l, t, r] = Pools.box(pool), { up } = ThrownLight.goes;
    return blocks.all.filter(({ box: [a, , b, foot] }) => a < r + up / 2 && b > l - up / 2 && foot < t && foot > t - up)
      .flatMap(({ drawn, high, box: [, , , foot] }) => Triangles.of(drawn.map(([x, y]) =>
        [x, Math.max(y, foot - high)] as const)).map(([x, y]) => ({ at: [x, y] as const, row: t + 1.5, deep: deep(foot),
        strong: 2.1 * (1 - 0.6 * (t - foot) / up) * (1 - 0.3 * (foot - y) / high), net: [x, foot - y] as const })));
  }
  // The floor under a tree, in squares of a few of the floor's: the more the further within the line of its leaves.
  private static beneath(line: readonly Point[], { far }: Falls): Corner[] {
    const [l, t, r, b] = Pools.edges(line), { side, whole } = ThrownLight.spread, all: Corner[] = [];
    for (let y = t; y < b; y += side) {
      for (let x = l; x < r; x += side) {
        const six = GlCard.six.map(([i, j]) => [x + i * side, y + j * side] as const)
          .map(at => ({ at, row: at[1], deep: far, net: at,
            strong: Math.min(1, Math.max(0, Pools.within(at, line) / whole)) }));
        for (const c of six.some(({ strong }) => strong) ? six : []) { all.push(c); }
      }
    }
    return all;
  }
  private static middle(line: readonly Point[]): Point {
    const [l, t, r, b] = Pools.edges(line);
    return [(l + r) / 2, (t + b) / 2];
  }
  private static part([x, y]: Point, [a, b]: Point, part: number): Point {
    return [x + (a - x) * part, y + (b - y) * part];
  }
  private static from(middle: Point, p: Point, by: number): Point {
    return ThrownLight.part(middle, p, 1 + by / Math.hypot(p[0] - middle[0], p[1] - middle[1]));
  }
  // What lies between two lines of as many points, in triangles, with how strong it is at the one and at the other.
  private static band(a: readonly Point[], b: readonly Point[],
    [near, far]: readonly [number, number]): (readonly [Point, number])[] {
    return a.flatMap((p, i) => {
      const j = (i + 1) % a.length, [q, r, s] = [a[j]!, b[i]!, b[j]!];
      return [[p, near], [q, near], [r, far], [q, near], [s, far], [r, far]] as const;
    });
  }
  // Over the floor and what stands on it, once they are lit, and before anybody is drawn there.
  draw({ view: { x, y, scale, wide, tall }, field, seconds }: Hall, net: WebGLTexture): void {
    const { card, card: { gl }, up, down } = this, how = [seconds % 6400, 0, 0, 0];
    const onto = [2 * scale / wide, -2 * scale / tall, 2 * x / wide - 1, 1 - 2 * y / tall];
    gl.blendFunc(gl.DST_COLOR, gl.ONE);
    for (const [all, sky] of [[up, ThrownLight.water], [down, ThrownLight.leaves]] as const) {
      if (!all.long) { continue; }
      // What comes from above falls on whatever stands there too.
      if (all === down) { gl.disable(gl.DEPTH_TEST); }
      card.use(thrown, { onto, how, sky }, { net, field }, standing);
      card.again(all);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
}
