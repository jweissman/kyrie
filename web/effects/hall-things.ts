import type { Thing } from '../arenas/arena-painter';
import type { Effect, Point, View } from './effect-types';
import { FigureSheet, type Placed } from './figure-sheet';
import { GlCard } from './gl-card';
import { figure, mirror, picture, shade } from './hall-shader';
import type { LitFigure, Shadow } from './lit-figure';
import { substances } from './substances';

type Sunk = (at: Point) => number;
// What they are drawn by: the view; the light on the floor; the fires; how far from the eye a place is; and when.
export interface Hall { view: View; field: WebGLTexture; sky: readonly number[]; fires: readonly Effect[];
  deep: (y: number) => number; seconds: number }

// Whoever stands on the floor and whatever lies there, with their shadows, and turned over in the water (OR-14180).
export class HallThings {
  readonly sheet: FigureSheet;
  constructor(private readonly card: GlCard, private readonly light: LitFigure,
    private readonly shown: (key: string) => WebGLTexture) {
    this.sheet = new FigureSheet(card);
  }
  // The shadow of each lies along the floor, from their feet the way it goes.
  shadows(all: readonly Placed[], { fires, seconds }: Hall, deep: number): void {
    const out = all.flatMap(p => this.light.shadows({ at: p.one.at, seconds, tall: p.one.tall }, fires)
      .flatMap(s => this.shadow(p, s, deep)));
    if (out.length) { this.card.use(shade, {}, { shown: this.sheet.picture }); this.card.draw(out); }
  }
  private shadow({ one: { tall, unit, put: [x, y] }, from, feet, square: [across, down] }: Placed,
    { way: [wx, wy], long, dark }: Shadow, deep: number): number[] {
    const wide = (from[2] - from[0]) / across, middle = from[0] + feet[0] / unit * across;
    const line = from[1] + feet[1] / unit * down;
    return GlCard.six.flatMap(([a, b]) => {
      const aside = (a - 0.5) * wide, up = (1 - b) * 1.05;
      const [px, py] = [wx * up * long - wy * aside, wy * up * long + wx * aside];
      return [...this.card.put(x + px * unit, y + py * unit),
        middle + aside * across, line - up * tall * 1.06 * down,
        dark, across, down, 0, 0, 0, 0, 0, ...from, up, 0, 0, deep];
    });
  }
  // sunk: how far down in water somebody at a place is, in squares; the line where they meet it is at their place.
  mirrors(all: readonly Placed[], { seconds }: Hall, { deep, sunk }: { deep: number; sunk: Sunk }): void {
    const out = all.flatMap(({ one: { at, tall, unit, put: [x, y] }, from, to, feet, square: [across, down] }) => {
      const line = from[1] + (feet[1] / unit - sunk(at)) * down, far = tall * 1.15 - sunk(at);
      return this.card.box([to[0], y, to[2], y + far * unit], (a, b) => [from[0] + a * (from[2] - from[0]),
        line - b * far * down, across, seconds, 0, 0, 0, 0, 0, 0, ...from,
        at[0] + (to[0] + a * (to[2] - to[0]) - x) / unit, at[1] + b * far, b * far, deep]);
    });
    if (out.length) { this.card.use(mirror, {}, { shown: this.sheet.picture }); this.card.draw(out); }
  }
  figures(all: readonly Placed[], hall: Hall, sunk: Sunk): void {
    const { card } = this, out = all.flatMap(p => this.figure(p, hall, sunk(p.one.at)));
    if (!out.length) { return; }
    card.use(figure, { glow: GlCard.part(substances.fire!.light!.colour) }, { shown: this.sheet.picture });
    card.draw(out);
  }
  private figure({ one: { at, tall, unit }, from, to, feet, square }: Placed, { fires, seconds, deep }: Hall,
    sunk: number): number[] {
    const { dim, warm } = this.light.lit({ at, seconds, tall }, fires), by = tall / 1.42;
    const line = sunk ? from[1] + (feet[1] / unit - sunk) * square[1] : 2;
    const fire = [0, 1].flatMap(i => warm[i] ? [...warm[i].from, warm[i].strong, 0] : [0, 0, 0, 0]);
    const told = [dim, line, 0.3, 0, ...fire];
    return this.card.box([to[0], to[1] + sunk * unit, to[2], to[3] + sunk * unit], (a, b) => [
      from[0] + a * (from[2] - from[0]), from[1] + b * (from[3] - from[1]), ...told,
      (a * (to[2] - to[0]) - feet[0]) / unit / by, (b * (to[3] - to[1]) - feet[1]) / unit / by + 0.75, 0, deep(at[1])]);
  }
  // Things of one picture that come one after another are drawn together; lies: only their shadows, so far off.
  things(all: readonly Thing[], hall: Hall, lies?: number): void {
    const { field, sky } = hall;
    for (let i = 0; i < all.length;) {
      const { key } = all[i]!, out: number[] = [];
      for (; all[i]?.key === key; i++) { out.push(...this.thing(all[i]!, hall, lies)); }
      this.card.use(picture, { sky }, { shown: this.shown(key), field });
      this.card.draw(out);
    }
  }
  // It, or its shadow, which falls further off the higher it is.
  private thing(t: Thing, { view: { x, y, scale, wide, tall }, deep }: Hall, lies?: number): number[] {
    const { picture: { width, height }, at, up, foot, unit } = t, by = scale / unit, shadow = lies !== undefined;
    const [l, top, w, h] = shadow ? t.shade : t.cut, [dx, dy] = shadow ? [up * 0.35, up * 0.25] : [0, -up];
    const [left, over] = [x + (at[0] + dx) * scale - foot[0] * by, y + (at[1] + dy) * scale - foot[1] * by];
    const told = [1, shadow ? 0 : 1, 0.85, 0, 0, 0, 0, 0, 0, 0, 0, 0, (x + at[0] * scale) / wide,
      1 - (y + (at[1] + 0.2) * scale) / tall, 0, lies ?? deep(at[1])];
    return this.card.box([left, over, left + w * by, over + h * by], (a, b) =>
      [(l + a * w) / width, (top + b * h) / height, ...told]);
  }
}
