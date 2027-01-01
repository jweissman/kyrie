import { Arches } from './arches';
import type { Brush } from './brush';
import { Coarse } from './coarse';
import { Field } from './field';
import type { Sheet } from './sheet';
import type { Walls } from './walls';

// Where less light comes: at the foot of a wall and of whatever stands on the floor, and in the shadow of either, which
// falls from the upper left.
export class Shade {
  // How much of the light from everywhere reaches each point; and how much of its own shadow lies on it.
  readonly soft: Field;
  readonly cast: Field;
  // The things that stand on it, with a soft edge: their feet, and which way their sides are turned.
  readonly feet: Field;
  // The horizontal travel of a ray for one square down the page. Glass and shadows share this direction.
  static readonly aside = 0.62;
  static readonly samples = 8;
  // How far down a ray comes that is let in by a window, for each square it goes down the page.
  static readonly falls = 0.36;
  constructor(sheet: Sheet, on: Brush, small: Field, walls: Walls) {
    const { unit, wide, tall, open, wall: { tall: high } } = sheet;
    // Where there is no wall nothing keeps the light from the edge of a floor.
    const near = high ? small.blurred(1) : new Field(small.wide, small.tall, 1), far = high ? small.blurred(3.2) : near;
    for (let s = 0; high && s < near.at.length; s++) {
      near.at[s] = Math.max(0,
        1 - 0.62 * Math.min(1, (1 - near.at[s]!) * 1.25) - 0.38 * Math.min(1, (1 - far.at[s]!) * 1.1));
    }
    const arches = Arches.shadow(sheet), spans = arches && new Coarse(arches, unit / Shade.samples, wide);
    const leaves = on.canopy && new Coarse(on.canopy, unit / Shade.samples, wide);
    const corners = new Coarse(near, unit / 4, wide);
    const foot = new Field(wide, tall);
    for (let s = 0; s < foot.at.length; s++) {
      const paint = on.paint[s * 4 + 3]! || (on.high[s]! > 0 ? 1 : 0);
      if (paint) { foot.at[s] = paint * Math.min(1, on.high[s]! * 2 / unit); }
    }
    const feet = foot.blurred(unit * 0.14, 1);
    this.feet = feet;
    this.soft = new Field(wide, tall);
    for (let y = 0, s = 0; y < tall; y++) {
      const light = corners.read(y), crown = leaves?.read(y), span = spans?.read(y);
      for (let x = 0; x < wide; x++, s++) {
        const sun = (crown ? 1 - 0.32 * crown[x]! : 1) * (span ? 1 - 0.55 * span[x]! : 1);
        if (!open.at[s]) { this.soft.at[s] = sun; continue; }
        const thing = Math.min(1, Math.max(0, feet.at[s]! - on.paint[s * 4 + 3]! * 0.6));
        this.soft.at[s] = light[x]! * (1 - 0.5 * thing) * sun;
      }
    }
    this.cast = this.shadows(sheet, on, walls);
    // What lies in the shadow of an arch is no darker for that of its pier.
    for (let y = 0, s = 0; spans && y < tall; y++) {
      for (let x = 0, span = spans.read(y); x < wide; x++, s++) { this.cast.at[s]! *= 1 - span[x]!; }
    }
  }
  // Row after row, the height the light goes over the floor at: as high as what it has just passed, and a point lower
  // for every row since.
  private shadows({ unit, wide, tall, open, plan: { shapes }, wall: { tall: high } }: Sheet, on: Brush,
    { high: walls, pier }: Walls): Field {
    // Under the ground whatever is no floor is rock; on a land there is nothing past a wall, nor where there is none.
    const rock = !shapes || shapes.land === 'under', out = new Field(wide, tall);
    const wall = unit * (high - 0.1), edge = 1 / Math.max(1, unit * 0.14), aside = Shade.aside;
    let last = new Float32Array(wide + 1).fill(wall), now = new Float32Array(wide + 1);
    for (let y = 0, s = 0; y < tall; y++) {
      let left = wall, before = 0;
      for (let x = 0; x < wide; x++, s++) {
        const past = last[x]! * (1 - aside) + left * aside - 1, own = open.at[s]! > 0.5 ? on.high[s]! * 0.8
          : pier?.[s] ? walls[s]! * 0.94 : rock || walls[s] ? wall : 0;
        left = last[x]!;
        now[x] = Math.max(0, past, own);
        const dark = Math.min(1, Math.max(0, (past - own) * edge)) * 0.39;
        // Its edge is softened to either side as it is drawn.
        out.at[s] = dark + before; before = dark;
      }
      [last, now] = [now, last];
    }
    return out;
  }
}
