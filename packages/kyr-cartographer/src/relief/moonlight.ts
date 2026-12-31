import { Ground } from '../ground';
import type { PlanWindow, Point } from '../plan-types';
import type { Colour } from './brush';
import type { Field } from './field';
import type { Sheet } from './sheet';

// Light of one colour that comes in at windows, and where it falls.
export interface Fallen { field: Field; colour: Colour }

// The night's light on the floors of a house, through its windows: long on the floor from those the moon is on, and a
// little by the others. Through one that is stained it falls in bands, one of each of its colours.
export class Moonlight {
  static readonly colour: Colour = [0.4, 0.55, 0.85];
  private static readonly stained: readonly Colour[] = [[0.3, 0.5, 1.15], [1.15, 0.86, 0.3], [1.1, 0.26, 0.24]];
  // small: how much of the floor is open, four points to a square, which is as fine as this is.
  static of(sheet: Sheet, small: Field): Fallen[] {
    const windows = sheet.plan.shapes?.windows ?? [], clear = windows.filter(w => !w.stained),
      stained = windows.filter(w => w.stained);
    return [...clear.length ? [{ field: this.clear(sheet, small, clear), colour: this.colour }] : [],
      ...stained.length ? this.stained.map((colour, i) => ({ colour, field: this.within(small, sheet.coarse()
        .with(...stained.map(w => this.band(this.fallen(w, w.side > 1 ? 4.8 : 2.4), i))).field) })) : []];
  }
  private static clear(sheet: Sheet, small: Field, windows: readonly PlanWindow[]): Field {
    const far = sheet.coarse().with(...windows.filter(w => w.side > 1).map(w => this.fallen(w, 3.4)));
    const near = sheet.coarse().with(...windows.filter(w => w.side < 2).map(w => this.fallen(w, 1.3))).field;
    far.field.more(near, 0.45);
    return this.within(small, far.field);
  }
  private static within(small: Field, light: Field): Field {
    const out = light.blurred(0.7, 1);
    for (let s = 0; s < out.at.length; s++) { out.at[s]! *= small.at[s]!; }
    return out;
  }
  // One of the bands across what a window lights, counted from it.
  private static band([a, b, c, d]: readonly Point[], i: number): Point[] {
    const n = this.stained.length, [from, to] = [i / n, (i + 0.9) / n];
    return [this.on(a!, d!, from), this.on(b!, c!, from), this.on(b!, c!, to), this.on(a!, d!, to)];
  }
  private static on(p: Point, q: Point, t: number): Point { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
  // What a window lights of the floor: a leaning shape, wider the farther it goes.
  private static fallen({ at: [x, y], side, wide }: PlanWindow, long: number): Point[] {
    const [dx, dy] = [Ground.dx[side], Ground.dy[side]], [ax, ay] = [Math.abs(dy), Math.abs(dx)], half = wide / 2;
    return [[-half, 0], [half, 0], [half * 1.35 + long * 0.28, long], [long * 0.28 - half * 1.35, long]]
      .map(([u, v]): Point => [x + ax * u! - dx * v!, y + ay * u! - dy * v!]);
  }
}
