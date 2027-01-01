import type { Blocks } from './blocks';
import type { Point } from './effect-types';
import type { GlCard, Kept } from './gl-card';
import { standing } from './hall-shader';
import type { Hall } from './hall-things';
import { type Pool, Pools } from './pools';
import { thrown } from './thrown-shader';
import { Triangles } from './triangles';

// One corner of it: a place as it is drawn; the row of the floor where its light is read, and how far off it is; how
// strong it is; and where in the net.
interface Corner { at: Point; row: number; deep: number; strong: number; net: Point }
// What of an arena it falls on, and how far off a place on its floor is, by how far down; the floor itself is so far.
interface Falls { water: readonly Pool[]; blocks: Blocks; deep: (y: number) => number; far: number }

// The net of light beyond the water (OR-14215): on the stones of its rim, and on the near side of whatever stands not
// far beyond it. All of it is told to the card once.
export class ThrownLight {
  // How far over the floor the light goes from the edge of the water, and how far to what stands up in it, in squares.
  private static readonly goes = { rim: 1.9, up: 16 } as const;
  // Its colour, the sky's, and how much of the fires' light it has.
  private static readonly water = [0.36, 0.42, 0.55, 0.5];
  private readonly up: Kept;
  constructor(private readonly card: GlCard, falls: Falls) {
    this.up = this.kept(falls.water.flatMap(p => [...ThrownLight.rim(p, falls), ...ThrownLight.sides(p, falls)]));
  }
  private kept(all: readonly Corner[]): Kept {
    return this.card.keep(all.flatMap(({ at, row, deep, strong, net }) =>
      [...at, row, deep, strong, ...net, 0, ...Array<number>(12).fill(0)]));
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
    const { card, card: { gl }, up } = this, how = [seconds % 6400, 0, 0, 0];
    if (!up.long) { return; }
    const onto = [2 * scale / wide, -2 * scale / tall, 2 * x / wide - 1, 1 - 2 * y / tall];
    gl.blendFunc(gl.DST_COLOR, gl.ONE);
    card.use(thrown, { onto, how, sky: ThrownLight.water }, { net, field }, standing);
    card.again(up);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
}
