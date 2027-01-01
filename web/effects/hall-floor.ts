import type { Tile } from '../arenas/arena-painter';
import type { Block, Blocks } from './blocks';
import type { Box, View } from './effect-types';
import type { GlCard, Kept } from './gl-card';
import { picture, shine, standing } from './hall-shader';
import { Triangles } from './triangles';

// What the floor is seen by: the view, the light that lies on it, and how much there is of the sky's.
interface Seen { view: View; field: WebGLTexture; sky: readonly number[] }

// The floor of an arena by its tiles, and the light upon it (OR-14180). What stands on it is in the same tiles, and is
// no floor: its top is over the flames and has none of their light, and its near side has what falls on the floor
// before it, less the higher it is. Its place is kept by the card, which then hides behind it whatever is further off.
export class HallFloor {
  private static readonly nothing = Array<number>(14).fill(0);
  private readonly stands: Kept;
  // deep: how far off a place on the floor is, by how far down it is.
  constructor(private readonly card: GlCard, blocks: Blocks,
    { shown, deep }: { shown: (key: string) => WebGLTexture; deep: (y: number) => number }) {
    this.shown = shown;
    // The nearest first, and of each its top: what is drawn is not drawn on again.
    this.stands = card.keep([...blocks.all].sort((a, b) => b.box[3] - a.box[3])
      .flatMap(b => HallFloor.side(b, deep(b.box[3]))));
  }
  private readonly shown: (key: string) => WebGLTexture;
  // Its top has no light, and its side that of the floor before it, less the higher.
  private static side({ foot, high, drawn, box: [, , , last] }: Block, deep: number): number[] {
    const top = foot.map(([x, y]) => [x, y - high] as const);
    return ([[top, 0], [drawn, 0.9]] as const).flatMap(([line, most]) => Triangles.of(line).flatMap(([x, y]) => {
      const up = Math.min(1, Math.max(0, (last - y) / (high + 0.01)));
      return [x, y, last + 0.15, deep, most * (1 - 0.45 * up), 0, ...HallFloor.nothing];
    }));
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
  // All of what is drawn so far taken so many times as the light there is. deep: how far off the floor itself is.
  light({ view: { x, y, scale, wide, tall }, field, sky }: Seen, deep: number): void {
    const { card, card: { gl } } = this;
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
    const onto = [2 * scale / wide, -2 * scale / tall, 2 * x / wide - 1, 1 - 2 * y / tall];
    card.use(shine, { sky, onto }, { field }, standing);
    card.again(this.stands);
    card.use(shine, { sky }, { field });
    card.draw(card.box([0, 0, wide, tall], (a, b) => [a, 1 - b, 1, ...HallFloor.nothing, deep]));
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthFunc(gl.LEQUAL); gl.depthMask(false);
  }
}
