import type { Brush } from './brush';
import { Coarse } from './coarse';
import { Field } from './field';
import type { Sheet } from './sheet';

// Where less light comes: at the foot of a wall and of whatever stands on the floor, and in the shadow of either, which
// falls from the upper left.
export class Shade {
  // How much of the light from everywhere reaches each point; and how much of its own shadow lies on it.
  readonly soft: Field;
  readonly cast: Field;
  private static readonly aside = 0.62;
  constructor(sheet: Sheet, on: Brush, small: Field) {
    const { unit, wide, tall, open } = sheet;
    const near = new Coarse(small.blurred(1), unit / 4, wide), far = new Coarse(small.blurred(3.2), unit / 4, wide);
    const foot = new Field(wide, tall);
    for (let s = 0; s < foot.at.length; s++) {
      const paint = on.paint[s * 4 + 3]!;
      if (paint) { foot.at[s] = paint * Math.min(1, on.high[s]! * 2 / unit); }
    }
    const feet = foot.blurred(unit * 0.14, 1);
    this.soft = new Field(wide, tall);
    for (let y = 0, s = 0; y < tall; y++) {
      const all = far.read(y), by = near.read(y);
      for (let x = 0; x < wide; x++, s++) {
        if (!open.at[s]) { continue; }
        const light = 1 - 0.62 * Math.min(1, (1 - by[x]!) * 1.25) - 0.38 * Math.min(1, (1 - all[x]!) * 1.1);
        const thing = Math.min(1, Math.max(0, feet.at[s]! - on.paint[s * 4 + 3]! * 0.6));
        this.soft.at[s] = Math.max(0, light) * (1 - 0.5 * thing);
      }
    }
    this.cast = this.shadows(sheet, on).blurred(Math.max(0.7, unit * 0.05), 1);
  }
  // Row after row, the height the light goes over the floor at: as high as what it has just passed, and a point lower
  // for every row since.
  private shadows({ unit, wide, tall, open }: Sheet, on: Brush): Field {
    const out = new Field(wide, tall), wall = unit * 0.95, edge = 1 / Math.max(1, unit * 0.14), aside = Shade.aside;
    let last = new Float32Array(wide + 1).fill(wall), now = new Float32Array(wide + 1);
    for (let y = 0, s = 0; y < tall; y++) {
      let left = wall;
      for (let x = 0; x < wide; x++, s++) {
        const past = last[x]! * (1 - aside) + left * aside - 1, own = open.at[s]! > 0.5 ? on.high[s]! * 0.8 : wall;
        left = last[x]!;
        now[x] = Math.max(0, past, own);
        out.at[s] = Math.min(1, Math.max(0, (past - own) * edge)) * 0.78;
      }
      [last, now] = [now, last];
    }
    return out;
  }
}
