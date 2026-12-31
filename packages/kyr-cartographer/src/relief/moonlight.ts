import { Ground } from '../ground';
import type { PlanWindow, Point } from '../plan-types';
import type { Field } from './field';
import type { Sheet } from './sheet';

// The night's light on the floors of a house, through its windows: long on the floor from those the moon is on, and a
// little by the others.
export class Moonlight {
  static readonly colour = [0.4, 0.55, 0.85] as const;
  // small: how much of the floor is open, four points to a square, which is as fine as this is.
  static of(sheet: Sheet, small: Field): Field | undefined {
    const windows = sheet.plan.shapes?.windows;
    if (!windows?.length) { return undefined; }
    const far = sheet.coarse().with(...windows.filter(w => w.side > 1).map(w => this.fallen(w, 3.4)));
    const near = sheet.coarse().with(...windows.filter(w => w.side < 2).map(w => this.fallen(w, 1.3))).field;
    far.field.more(near, 0.45);
    const out = far.field.blurred(0.7, 1);
    for (let s = 0; s < out.at.length; s++) { out.at[s]! *= small.at[s]!; }
    return out;
  }
  // What a window lights of the floor: a leaning shape, wider the farther it goes.
  private static fallen({ at: [x, y], side, wide }: PlanWindow, long: number): Point[] {
    const [dx, dy] = [Ground.dx[side], Ground.dy[side]], [ax, ay] = [Math.abs(dy), Math.abs(dx)], half = wide / 2;
    return [[-half, 0], [half, 0], [half * 1.35 + long * 0.28, long], [long * 0.28 - half * 1.35, long]]
      .map(([u, v]): Point => [x + ax * u! - dx * v!, y + ay * u! - dy * v!]);
  }
}
