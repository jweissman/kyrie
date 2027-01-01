import type { Box, Point } from './effect-types';
import { GlPrograms } from './gl-programs';
import { type Pool, Pools, type Ring } from './pools';
import { substances } from './substances';
import { water } from './water-shader';

// What the surface is seen with: what stands beyond it (Pools.mirrored); the fires, each where it is, how high and how
// bright; and the rings upon it.
export interface Surface { piers: readonly number[][]; fires: readonly number[][]; rings: readonly Ring[] }

// The picture of a pool's surface, as much of it as is seen.
export class PoolPainter {
  // The longest that its picture is made, in points: larger than this, and it is drawn out.
  private static readonly most = 720;
  private readonly card = new GlPrograms(`attribute vec4 place; varying vec2 at; varying vec4 form, turned, self, stood;
    void main() { at = place.zw; form = turned = self = stood = vec4(0.0); gl_Position = vec4(place.xy, 0.0, 1.0); }`,
  ['place']);
  get able(): boolean { return this.card.able; }
  // box: what is seen of it, in squares, at so many points to each. Gives its picture, all of which is that box.
  paint(pool: Pool, surface: Surface, { box: [l, t, r, b], scale, seconds }:
  { box: Box; scale: number; seconds: number }): HTMLCanvasElement {
    const { card, card: { gl, sheet } } = this, { colours, strong, grain } = substances.water!;
    const by = Math.min(scale, PoolPainter.most / Math.max(r - l, b - t));
    const [wide, tall] = [Math.ceil((r - l) * by), Math.ceil((b - t) * by)];
    if (sheet.width !== wide || sheet.height !== tall) { [sheet.width, sheet.height] = [wide, tall]; }
    gl.viewport(0, 0, wide, tall);
    gl.disable(gl.BLEND);
    const [x, y, z, w] = Pools.box(pool), { six } = PoolPainter;
    card.use(water, {
      colours: colours.flatMap(c => [...GlPrograms.part(c), 0]),
      about: [(x + z) / 2, (y + w) / 2, (z - x) / 2, (w - y) / 2],
      how: [seconds * grain.speed % 6400, strong, 0, 0], glow: [...GlPrograms.part(substances.fire!.light!.colour), 0],
      piers: six(surface.piers), fires: six(surface.fires),
      rings: PoolPainter.rows(surface.rings.map(ring => PoolPainter.ring(ring, seconds)), Pools.rings.most),
    });
    card.draw([[l, t, -1, 1], [r, t, 1, 1], [l, b, -1, -1], [l, b, -1, -1], [r, t, 1, 1], [r, b, 1, -1]]
      .flatMap(([px, py, cx, cy]) => [cx!, cy!, px!, py!]));
    return sheet;
  }
  // It comes up as the foot goes in, and is gone by its end.
  private static ring({ at: [x, y], since, strong }: Ring, seconds: number): number[] {
    const age = seconds - since, part = age / Pools.rings.seconds;
    return [x, y, age, strong * Math.min(1, age * 4) * Math.max(0, 1 - part) ** 1.5];
  }
  private static six(all: readonly number[][]): number[] { return PoolPainter.rows(all, 6); }
  private static rows(all: readonly (readonly number[])[], most: number): number[] {
    return Array.from({ length: most }, (_, i) => all[i] ?? [0, 0, 0, 0]).flat();
  }
  static near(all: readonly number[][], [x, y]: Point): number[][] {
    return [...all].sort((a, b) => Math.hypot(a[0]! - x, a[1]! - y) - Math.hypot(b[0]! - x, b[1]! - y)).slice(0, 6);
  }
}
