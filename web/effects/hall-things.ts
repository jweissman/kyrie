import type { Thing } from '../arenas/arena-painter';
import type { Box, Effect, Point, View } from './effect-types';
import { FigureSheet, type Placed } from './figure-sheet';
import { GlCard } from './gl-card';
import { figure, mirror, picture, shade } from './hall-shader';
import type { LitFigure } from './lit-figure';
import { substances } from './substances';

// What they are drawn by: the view; the light on the floor; the fires; how far from the eye a place is; and when.
export interface Hall { view: View; field: WebGLTexture; sky: readonly number[]; fires: readonly Effect[];
  deep: (y: number) => number; seconds: number }

// Whoever stands on the floor and whatever lies there, with their shadows, and turned over in the water (OR-14180).
export class HallThings {
  readonly sheet: FigureSheet;
  constructor(private readonly card: GlCard, private readonly light: LitFigure, private readonly shown: (key: string) => WebGLTexture) {
    this.sheet = new FigureSheet(card);
  }
  // The shadow of each lies along the floor, from their feet the way it goes.
  shadows(all: readonly Placed[], { fires, seconds }: Hall, deep: number): void {
    const { card } = this, out: number[] = [];
    for (const { one: { at, tall, unit, put: [x, y] }, from, feet, square } of all) {
      const [left, top, right] = from, line = top + feet[1] / unit * square[1], high = tall * 1.06;
      for (const { way: [wx, wy], long, dark } of this.light.shadows({ at, seconds, tall }, fires)) {
        const half_ = (right - left) / square[0] / 2, middle = left + feet[0] / unit * square[0];
        for (const [a, b] of GlCard.six) {
          const aside = (a - 0.5) * 2 * half_, up = (1 - b) * 1.05;
          out.push(...card.put(x + (-wy * aside + wx * up * long) * unit, y + (wx * aside + wy * up * long) * unit),
            middle + aside * square[0], line - up * high * square[1], dark, ...square, 0, 0, 0, 0, 0, ...from, up, 0, 0, deep);
        }
      }
    }
    if (out.length) { card.use(shade, {}, { shown: this.sheet.picture }); card.draw(out); }
  }
  // sunk: how far down in water somebody at a place is, in squares; the line where they meet it is at their place.
  mirrors(all: readonly Placed[], { seconds }: Hall, { deep, sunk }: { deep: number; sunk: (at: Point) => number }): void {
    const { card } = this, out = all.flatMap(({ one: { at, tall, unit, put: [x, y] }, from, to, feet, square }) => {
      const line = from[1] + feet[1] / unit * square[1] - sunk(at) * square[1], far = tall * 1.15 - sunk(at);
      return card.box([to[0], y, to[2], y + far * unit], (a, b) => [from[0] + a * (from[2] - from[0]),
        line - b * far * square[1], square[0], seconds, 0, 0, 0, 0, 0, 0, ...from, at[0] + (to[0] - x) / unit * (1 - 2 * a),
        at[1] + b * far, b * far, deep]);
    });
    if (out.length) { card.use(mirror, {}, { shown: this.sheet.picture }); card.draw(out); }
  }
  figures(all: readonly Placed[], { fires, seconds, deep }: Hall, sunk: (at: Point) => number): void {
    const { card } = this, out = all.flatMap(({ one: { at, tall, unit }, from, to, feet, square }) => {
      const { dim, warm } = this.light.lit({ at, seconds, tall }, fires), by = tall / 1.42, down = sunk(at);
      const line = from[1] + feet[1] / unit * square[1] - down * square[1];
      const fire = (i: number) => warm[i] ? [...warm[i].from, warm[i].strong, 0] : [0, 0, 0, 0];
      return card.box(HallThings.moved(to, 0, down * unit), (a, b) => [from[0] + a * (from[2] - from[0]),
        from[1] + b * (from[3] - from[1]), dim, down ? line : 2, 0.3, 0, ...fire(0), ...fire(1),
        (a * (to[2] - to[0]) - feet[0]) / unit / by, (b * (to[3] - to[1]) - feet[1]) / unit / by + 0.75, 0, deep(at[1])]);
    });
    if (out.length) {
      card.use(figure, { glow: GlCard.part(substances.fire!.light!.colour) }, { shown: this.sheet.picture });
      card.draw(out);
    }
  }
  // Things of one picture that come one after another are drawn together. cut: which part of the picture, as it is or
  // its shadow, which falls further off the higher it is.
  things(all: readonly Thing[], { view, field, sky, deep }: Hall, lies?: number): void {
    const { card } = this;
    for (let i = 0; i < all.length;) {
      const { key, picture: { width, height } } = all[i]!, out: number[] = [];
      for (; all[i]?.key === key; i++) {
        const t = all[i]!, by = view.scale / t.unit, [l, top, w, h] = lies === undefined ? t.cut : t.shade;
        const [dx, dy] = lies === undefined ? [0, -t.up] : [t.up * 0.35, t.up * 0.25];
        const x = view.x + (t.at[0] + dx) * view.scale - t.foot[0] * by, y = view.y + (t.at[1] + dy) * view.scale - t.foot[1] * by;
        const foot = [(view.x + t.at[0] * view.scale) / view.wide, 1 - (view.y + (t.at[1] + 0.2) * view.scale) / view.tall];
        out.push(...card.box([x, y, x + w * by, y + h * by], (a, b) => [(l + a * w) / width, (top + b * h) / height,
          1, lies === undefined ? 1 : 0, 0.85, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...foot, 0, lies ?? deep(t.at[1])]));
      }
      card.use(picture, { sky }, { shown: this.shown(key), field });
      card.draw(out);
    }
  }
  private static moved([l, t, r, b]: Box, x: number, y: number): Box { return [l + x, t + y, r + x, b + y]; }
}
