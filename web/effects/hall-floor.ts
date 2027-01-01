import type { Tile } from '../arenas/arena-painter';
import type { Block, Blocks } from './blocks';
import type { Box, Point, View } from './effect-types';
import type { GlCard } from './gl-card';
import { picture, shine } from './hall-shader';
import { Triangles } from './triangles';

// An outline in triangles: of a thing as it is drawn, and of its top alone.
interface Stands { block: Block; drawn: readonly Point[]; top: readonly Point[] }
// What the floor is seen by: the view, the light that lies on it, and how much there is of the sky's.
interface Seen { view: View; field: WebGLTexture; sky: readonly number[] }

// The floor of an arena by its tiles, and the light upon it (OR-14180). What stands on it is in the same tiles, and is no
// floor: its top is over the flames and has none of their light, and its near side has what falls on the floor before
// it, less the higher it is. Its place is kept by the card, which then hides behind it whatever is further from the eye.
export class HallFloor {
  private static readonly nothing = Array<number>(14).fill(0);
  private readonly stands: readonly Stands[];
  constructor(private readonly card: GlCard, blocks: Blocks, private readonly shown: (key: string) => WebGLTexture) {
    this.stands = blocks.all.map(block => ({ block, drawn: Triangles.of(block.drawn),
      top: Triangles.of(block.foot.map(([x, y]) => [x, y - block.high] as const)) }))
      .sort((a, b) => b.block.box[3] - a.block.box[3]);
  }
  // lit: how much of the fires' light each has here; where it is not said, the floor is lit afterwards.
  tiles(all: readonly Tile[], { view, field, sky }: Seen, lit?: number): void {
    const { card } = this, { x, y, scale, wide, tall } = view, now = lit === undefined ? 0 : 1;
    for (const { key, at: [l, t, w, h], part } of all) {
      const to: Box = [x + l * scale, y + t * scale, x + (l + w) * scale, y + (t + h) * scale];
      if (to[2] < 0 || to[3] < 0 || to[0] > wide || to[1] > tall) { continue; }
      card.use(picture, { sky }, { shown: this.shown(key), field });
      card.draw(card.box(to, (a, b) => [a, b, part, now, lit ?? 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        (to[0] + a * (to[2] - to[0])) / wide, 1 - (to[1] + b * (to[3] - to[1])) / tall, 0, 0]));
    }
  }
  // All of what is drawn so far taken so many times as the light there is. deep: how far off a place is, and the floor.
  light({ view, field, sky }: Seen, { deep, floor }: { deep: (y: number) => number; floor: number }): void {
    const { card, card: { gl } } = this, out: number[] = [];
    // The nearest first, and of each its top: what is drawn is not drawn on again.
    for (const s of this.stands) { if (HallFloor.near(s.block, view)) { out.push(...this.side(s, view, deep)); } }
    out.push(...card.box([0, 0, view.wide, view.tall], (a, b) => [a, 1 - b, 1, ...HallFloor.nothing, floor]));
    card.use(shine, { sky }, { field });
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
    card.draw(out);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthFunc(gl.LEQUAL); gl.depthMask(false);
  }
  private static near({ box: [l, t, r, b], high }: Block, { x, y, scale, wide, tall }: View): boolean {
    return x + r * scale > 0 && x + l * scale < wide && y + b * scale > 0 && y + (t - high) * scale < tall;
  }
  private side({ block: { box: [, , , foot], high }, drawn, top }: Stands, { x, y, scale, wide, tall }: View,
    deep: (y: number) => number): number[] {
    const row = 1 - (y + (foot + 0.15) * scale) / tall, off = deep(foot);
    return ([[top, 0], [drawn, 0.9]] as const).flatMap(([line, most]) => line.flatMap(([a, b]) => {
      const px = x + a * scale, up = Math.min(1, Math.max(0, (foot - b) / (high + 0.01)));
      return [...this.card.put(px, y + b * scale), px / wide, row, most * (1 - 0.45 * up), ...HallFloor.nothing, off];
    }));
  }
}
