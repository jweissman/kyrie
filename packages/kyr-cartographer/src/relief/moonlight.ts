import { Ground } from '../ground';
import type { PlanWindow, Point } from '../plan-types';
import type { Colour } from './brush';
import type { Field } from './field';
import { Shade } from './shade';
import type { Sheet } from './sheet';

// Light of one colour that comes in at windows, and where it falls.
export interface Fallen { field: Field; colour: Colour }

// The same rays that cast the shadows enter through the back and left walls. Glass on the
// shaded sides is visible without throwing another image on the floor. Coloured glass has a light of its own (glass/).
export class Moonlight {
  static readonly colour: Colour = [0.4, 0.55, 0.85];
  // small: how much of the floor is open, four points to a square, which is as fine as this is.
  static of(sheet: Sheet, small: Field): Fallen[] {
    const clear = (sheet.plan.shapes?.windows ?? []).filter(w => !w.stained && w.side > 1);
    return clear.length ? [{ field: this.clear(sheet, small, clear), colour: this.colour }] : [];
  }
  private static clear(sheet: Sheet, small: Field, windows: readonly PlanWindow[]): Field {
    return this.within(small, sheet.coarse().with(...windows.map(w => this.fallen(w, 3.4))).field);
  }
  private static within(small: Field, light: Field): Field {
    const out = light.blurred(0.7, 1);
    for (let s = 0; s < out.at.length; s++) { out.at[s]! *= small.at[s]!; }
    return out;
  }
  private static fallen({ at: [x, y], side, wide }: PlanWindow, long: number): Point[] {
    const a = Math.abs(Ground.dy[side]) * wide / 2, b = Math.abs(Ground.dx[side]) * wide / 2;
    const u = x + Shade.aside * long, v = y + long;
    return [[x - a, y - b], [x + a, y + b], [u + a, v + b], [u - a, v - b]];
  }
}
