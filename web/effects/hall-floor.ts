import type { Tile } from '../arenas/arena-painter';
import type { Block, Blocks } from './blocks';
import type { Point, View } from './effect-types';
import { GlCard, type Kept } from './gl-card';
import { opened, picture, shine, standing } from './hall-shader';
import { Quads } from './quads';
import { Slabs, type Slab } from './slabs';
import { Triangles } from './triangles';

// What the floor is seen by: the view, the light that lies on it, and how much there is of the sky's.
interface Seen { view: View; field: WebGLTexture; sky: readonly number[];
  // About whom it is open, so far on the floor (Frame.opens).
  opens?: { at: Point; reach: number } }

// The floor of an arena by its tiles, and the light upon it (OR-14180). What stands on it is in the same tiles, and is
// no floor: its top is over the flames and has none of their light, and its near side has what falls on the floor
// before it, less the higher it is. Its place is kept by the card, which then hides behind it whatever is further off.
export class HallFloor {
  private static readonly nothing = Array<number>(14).fill(0);
  private readonly stands: Kept;
  private readonly sprawls: Kept;
  // The whole of the view.
  private readonly whole: Kept;
  private readonly quads: Quads;
  private readonly told = Array<number>(16).fill(0);
  // deep: how far off a place on the floor is, by how far down it is; far: how far the floor itself is.
  constructor(private readonly card: GlCard, blocks: Blocks,
    { shown, deep, far }: { shown: (key: string) => WebGLTexture; deep: (y: number) => number; far: number }) {
    [this.shown, this.quads] = [shown, new Quads(card)];
    // The nearest first, and of each its top: what is drawn is not drawn on again.
    this.stands = card.keep(blocks.all.filter(b => !b.sprawls).sort((a, b) => b.box[3] - a.box[3])
      .flatMap(b => b.shaped ? HallFloor.shape(b, deep)
        : Slabs.of(b.foot).flatMap(slab => HallFloor.side(b, slab, deep(Slabs.row(slab))))));
    this.sprawls = card.keep(blocks.all.filter(b => b.sprawls).flatMap(({ drawn, high }) =>
      Slabs.of(drawn).flatMap(({ far: [a, b], near: [c, d] }) => {
        const by = deep(Slabs.row({ far: [[a[0], a[1] + high], [b[0], b[1] + high]], near: [c, d] }));
        return Triangles.of([a, b, d, c]).flatMap(([x, y]) => [x, y, y, by, 0, 0, ...HallFloor.nothing]);
      })));
    this.whole = card.keep(GlCard.six.flatMap(([a, b]) => [a * 2 - 1, b * 2 - 1, a, b, 1, ...HallFloor.nothing, far]));
  }
  // What has a shape of its own, by its outline: it is as far off as the back of its foot, and has the light of the
  // floor before it, less the higher.
  private static shape({ drawn, high, box: [, back, , last] }: Block, deep: (y: number) => number): number[] {
    const by = deep(Math.min(last, back + Slabs.past));
    return Triangles.of(drawn).flatMap(([x, y]) =>
      [x, y, last + 0.15, by, 0.9 * (1 - 0.45 * Math.min(1, Math.max(0, (last - y) / high))), 0, ...HallFloor.nothing]);
  }
  // A part of it: its top has no light, and its side that of the floor before it, less the higher.
  private static side({ high, box: [, , , last] }: Block, { far, near }: Slab, deep: number): number[] {
    const [[a, b], [left, right]] = [far, near].map(edge => edge.map(([x, y]) => [x, y - high] as const)) as
      [[Point, Point], [Point, Point]], [one, two] = near;
    return ([[[a, b, right, left], 0], [[left, right, two, one], 0.9]] as const).flatMap(([line, most]) =>
      Triangles.of(line).flatMap(([x, y]) => {
        const over = Math.min(1, Math.max(0, (last - y) / (high + 0.01)));
        return [x, y, last + 0.15, deep, most * (1 - 0.45 * over), 0, ...HallFloor.nothing];
      }));
  }
  // lit: how much of the fires' light each has here; where it is not said, the floor is lit afterwards.
  tiles(all: readonly Tile[], { view, field, sky, opens }: Seen, lit?: number): void {
    const { card, told, quads } = this, { x, y, scale, wide, tall } = view;
    told[1] = lit === undefined ? 0 : 1; told[2] = lit ?? 0;
    told[12] = 1 / wide; told[13] = 1 / tall; told[14] = 1;
    const open = opens && this.open(opens, view, lit === undefined ? -0.55 : 0.85);
    for (const { key, at: [l, t, w, h], part } of all) {
      const [left, over] = [x + l * scale, y + t * scale], [right, under] = [left + w * scale, over + h * scale];
      if (right < 0 || under < 0 || left > wide || over > tall) { continue; }
      told[0] = part;
      quads.add([left, over, right, under], HallFloor.all, told);
      card.use(open ? opened : picture, { sky, ...open && { open } }, { shown: this.shown(key), field });
      quads.sent();
    }
  }
  private open({ at, reach }: NonNullable<Seen['opens']>, { x, y, scale }: View, how: number): number[] {
    return [x + at[0] * scale, this.card.canvas.height - (y + (at[1] - 0.5) * scale), reach * scale, how];
  }
  private static readonly all = [0, 0, 1, 1] as const;
  private readonly shown: (key: string) => WebGLTexture;
  // All of what is drawn so far taken so many times as the light there is.
  light({ view: { x, y, scale, wide, tall }, field, sky }: Seen): void {
    const { card, card: { gl } } = this;
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
    card.use(shine, { sky, onto: HallFloor.onto({ x, y, scale, wide, tall }) }, { field }, standing);
    card.again(this.stands);
    card.use(shine, { sky }, { field });
    card.again(this.whole);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthFunc(gl.LEQUAL); gl.depthMask(false);
  }
  // Where what stands on it is, for the card alone, whoever it hides being drawn after; its light is on it already.
  stand({ view, field, sky }: Seen): void {
    const { card, card: { gl } } = this;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
    gl.colorMask(false, false, false, false);
    card.use(shine, { sky, onto: HallFloor.onto(view) }, { field }, standing);
    card.again(this.stands);
    gl.colorMask(true, true, true, true);
    gl.depthFunc(gl.LEQUAL);
  }
  private static onto({ x, y, scale, wide, tall }: View): number[] {
    return [2 * scale / wide, -2 * scale / tall, 2 * x / wide - 1, 1 - 2 * y / tall];
  }
  // What sprawls has the light, the shadows and the mist of the floor it lies on, and only then hides whatever is
  // further off: else all of its outline would be seen, which is cut in small straight lines.
  hides({ view, field, sky }: Seen): void {
    const { card, card: { gl }, sprawls } = this;
    if (!sprawls.long) { return; }
    gl.colorMask(false, false, false, false); gl.depthMask(true);
    card.use(shine, { sky, onto: HallFloor.onto(view) }, { field }, standing);
    card.again(sprawls);
    gl.colorMask(true, true, true, true); gl.depthMask(false);
  }
}
