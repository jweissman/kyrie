import { Ground } from '../ground';
import type { PlanWindow, Point } from '../plan-types';
import type { Colour } from './brush';
import type { Field } from './field';
import { Panes } from './panes';
import type { Sheet } from './sheet';

// Light of one colour that comes in at windows, and where it falls.
export interface Fallen { field: Field; colour: Colour; stained?: true }

// The night's light on the floors of a house, through its windows: long on the floor from those the moon is on, and a
// little by the others. Through one that is stained it falls in the colours of its two
// lights, side by side.
export class Moonlight {
  static readonly colour: Colour = [0.4, 0.55, 0.85];
  // How strong the light of coloured glass is on the floor.
  private static readonly strong = 1 / 150;
  // small: how much of the floor is open, four points to a square, which is as fine as this is.
  static of(sheet: Sheet, small: Field): Fallen[] {
    const windows = sheet.plan.shapes?.windows ?? [], clear = windows.filter(w => !w.stained);
    return [...clear.length ? [{ field: this.clear(sheet, small, clear), colour: this.colour }] : [],
      ...clear.length < windows.length ? Panes.glass.map(([r, g, b], i): Fallen => ({ stained: true,
        colour: [r * this.strong, g * this.strong, b * this.strong], field: this.within(small, sheet.coarse()
          .with(...windows.flatMap((w, n) => w.stained ? this.lights(w, [n, i]) : [])).field) })) : []];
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
  // What falls through the lights of a stained window that have one colour of its glass.
  private static lights(window: PlanWindow, [which, colour]: Point): Point[][] {
    const [a, b, c, d] = this.fallen(window, window.side > 1 ? 4.2 : 2) as [Point, Point, Point, Point];
    return [0, 1].filter(k => Panes.coloured(which, k) === colour).map(k => [this.on(a, b, k / 2),
      this.on(a, b, (k + 1) / 2), this.on(d, c, (k + 1) / 2), this.on(d, c, k / 2)]);
  }
  private static on(p: Point, q: Point, t: number): Point {
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  // What a window lights of the floor: a leaning shape, wider the farther it goes.
  private static fallen({ at: [x, y], side, wide }: PlanWindow, long: number): Point[] {
    const [dx, dy] = [Ground.dx[side], Ground.dy[side]], [ax, ay] = [Math.abs(dy), Math.abs(dx)], half = wide / 2;
    return [[-half, 0], [half, 0], [half * 1.35 + long * 0.28, long], [long * 0.28 - half * 1.35, long]]
      .map(([u, v]): Point => [x + ax * u! - dx * v!, y + ay * u! - dy * v!]);
  }
}
