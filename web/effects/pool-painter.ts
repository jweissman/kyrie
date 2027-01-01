import type { Box, View } from './effect-types';
import { GlPrograms } from './gl-programs';
import { type Pool, Pools, type Ring } from './pools';
import { substances } from './substances';
import { water } from './water-shader';

// What stands beyond a pool and is seen in it: the middle of each pillar, half its width and the foot of its near side;
// and each fire, where it is and how bright.
export interface Beyond { piers: readonly number[][]; fires: readonly number[][] }
// A pool as it is to be drawn: what of it is in view, in squares; the rings on it; and when.
export interface Surface { pool: Pool; box: Box; beyond: Beyond; rings: readonly Ring[]; seconds: number }

// Draws the surface of still water on the effects' sheet, by the light that is there already.
export class PoolPainter {
  // The longest that its picture is made, in points: larger than this, and it is drawn out.
  private static readonly most = 720;
  private field?: WebGLTexture;
  constructor(private readonly card: GlPrograms) {}
  forget(): void { this.field = undefined; }
  // How many points its picture is made at.
  static made({ box: [l, t, r, b] }: Surface, { scale }: View): readonly [number, number] {
    const by = Math.min(scale, PoolPainter.most / Math.max(r - l, b - t));
    return [Math.max(1, Math.ceil((r - l) * by)), Math.max(1, Math.ceil((b - t) * by))];
  }
  // Keeps the light of the floor as it stands on the sheet, for the water to throw back.
  keep([, , wide, tall]: Box): void {
    const { card: { gl, sheet } } = this;
    this.field ??= gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.field);
    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, sheet.height - tall, wide, tall, 0);
    this.card.held(gl.LINEAR, [gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE]);
  }
  // place: where on the sheet.
  draw({ pool, box: [l, t, r, b], beyond, rings, seconds }: Surface, [x, y, w, h]: Box, view: View): void {
    const { card, card: { gl, sheet } } = this, { colours, strong, grain } = substances.water!, { rows } = PoolPainter;
    const [left, top, right, foot] = Pools.box(pool), { scale, wide, tall } = view;
    gl.bindTexture(gl.TEXTURE_2D, this.field!);
    card.use(water, {
      colours: colours.flatMap(c => [...GlPrograms.part(c), 0]),
      about: [(left + right) / 2, (top + foot) / 2, (right - left) / 2, (foot - top) / 2],
      how: [seconds * grain.speed % 6400, strong, 0, 0], glow: [...GlPrograms.part(substances.fire!.light!.colour), 0],
      piers: rows(beyond.piers, 6), fires: rows(beyond.fires, 6),
      rings: rows(rings.map(ring => PoolPainter.ring(ring, seconds)), Pools.rings.most),
      seen: [scale / wide, -scale / tall, view.x / wide, 1 - view.y / tall],
    });
    card.draw(([[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]] as const).flatMap(([a, c]) => [
      (x + a * w) / sheet.width * 2 - 1, 1 - (y + c * h) / sheet.height * 2, l + a * (r - l), t + c * (b - t),
      ...Array<number>(16).fill(0)]));
  }
  // It comes up as the foot goes in, and is gone by its end.
  private static ring({ at: [x, y], since, strong }: Ring, seconds: number): number[] {
    const age = seconds - since, part = age / Pools.rings.seconds;
    return [x, y, age, strong * Math.min(1, age * 4) * Math.max(0, 1 - part) ** 1.5];
  }
  private static rows(all: readonly (readonly number[])[], most: number): number[] {
    return Array.from({ length: most }, (_, i) => all[i] ?? [0, 0, 0, 0]).flat();
  }
}
