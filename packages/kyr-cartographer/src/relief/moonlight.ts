import { Ground } from '../ground';
import type { PlanWindow, Point } from '../plan-types';
import type { Colour } from './brush';
import type { Field } from './field';
import { Shade } from './shade';
import { Panes } from './panes';
import type { Sheet } from './sheet';

// Light of one colour that comes in at windows, and where it falls.
export interface Fallen { field: Field; colour: Colour; stained?: true }

// The same rays that cast the shadows enter through the back and left walls. Glass on the
// shaded sides is visible without throwing another image on the floor.
export class Moonlight {
  static readonly colour: Colour = [0.4, 0.55, 0.85];
  // How strong the light of coloured glass is on the floor.
  private static readonly strong = 1 / 150;
  // small: how much of the floor is open, four points to a square, which is as fine as this is.
  static of(sheet: Sheet, small: Field): Fallen[] {
    const windows = sheet.plan.shapes?.windows ?? [];
    const clear = windows.filter(w => !w.stained && w.side > 1);
    const glass = windows.flatMap((w, n) => w.stained && !w.tracery && w.side > 1 ? [{ w, n }] : []);
    return [...clear.length ? [{ field: this.clear(sheet, small, clear), colour: this.colour }] : [],
      ...glass.length ? Panes.glass.map(([r, g, b], i): Fallen => ({ stained: true,
        colour: [r * this.strong, g * this.strong, b * this.strong], field: this.within(small, sheet.coarse()
          .with(...glass.flatMap(({ w, n }) => this.lights(w, [n, i]))).field) })) : []];
  }
  private static clear(sheet: Sheet, small: Field, windows: readonly PlanWindow[]): Field {
    return this.within(small, sheet.coarse().with(...windows.map(w => this.fallen(w, 3.4))).field);
  }
  private static within(small: Field, light: Field): Field {
    const out = light.blurred(0.7, 1);
    for (let s = 0; s < out.at.length; s++) { out.at[s]! *= small.at[s]!; }
    return out;
  }
  // What falls through the lights of a stained window that have one colour of its glass.
  private static lights(window: PlanWindow, [which, colour]: Point): Point[][] {
    const [a, b, c, d] = this.fallen(window, 4.2) as [Point, Point, Point, Point];
    return [0, 1].filter(k => Panes.coloured(which, k) === colour).map(k => [this.on(a, b, k / 2),
      this.on(a, b, (k + 1) / 2), this.on(d, c, (k + 1) / 2), this.on(d, c, k / 2)]);
  }
  private static on(p: Point, q: Point, t: number): Point {
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  private static fallen({ at: [x, y], side, wide }: PlanWindow, long: number): Point[] {
    const a = Math.abs(Ground.dy[side]) * wide / 2, b = Math.abs(Ground.dx[side]) * wide / 2;
    const u = x + Shade.aside * long, v = y + long;
    return [[x - a, y - b], [x + a, y + b], [u + a, v + b], [u - a, v - b]];
  }
}
