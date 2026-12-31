import type { Box, FloorPlan } from '../plan-types';
import { PlanBounds } from '../plan-bounds';
import type { Brush } from './brush';
import { FloorStone } from './floor';
import { Field } from './field';
import { Lamplight } from './light';
import { Outside } from './outside';
import { Raised } from './raised';
import { Shade } from './shade';
import { Sheet } from './sheet';
import { Things } from './things';
import { Walls } from './walls';
import { DoorsAndStairs } from './ways';

// A picture: red, green, blue and how solid, for every point, row by row; and the box of the plan it is of, in squares.
export interface Picture { wide: number; tall: number; rgba: Uint8ClampedArray<ArrayBuffer>; box: Box }

// A floor drawn as if it were built small and lit: its stone, what lies on it and stands on it, the walls behind it
// standing and those before it cut low. It is made once of a plan; the lantern of the company is hung in it after, so
// that a step from room to room costs no more than that.
export class PlanRelief {
  readonly sheet: Sheet;
  readonly stone: Float32Array;
  readonly things: Brush;
  readonly walls: Walls;
  readonly outside: Outside;
  readonly shade: Shade;
  readonly lamps: Field;
  // How much of the floor is open, four points to a square.
  readonly small: Field;
  readonly lamplight: Lamplight;
  // unit: how many points a square is across, a whole number.
  constructor(readonly plan: FloorPlan, unit: number) {
    const box = PlanRelief.box(plan), [left, top, across, down] = box, fine = Lamplight.fine;
    this.sheet = new Sheet(plan, unit, { left, top, across, down });
    const { sheet } = this, lies = sheet.brush();
    this.things = sheet.brush();
    const lamps = Things.of(plan, this.things, lies);
    DoorsAndStairs.of(sheet, this.things, lies);
    this.stone = FloorStone.of(sheet, lies);
    this.walls = new Walls(sheet);
    this.outside = new Outside(sheet, this.walls);
    this.small = sheet.open.small(unit / fine, across * fine, down * fine);
    this.shade = new Shade(sheet, this.things, this.small);
    this.lamplight = new Lamplight(sheet, this.small);
    this.lamps = this.lamplight.of(lamps);
  }
  // What of the plan is drawn on: all of the floor, and about it as far as the rock is seen.
  static box(plan: FloorPlan): Box {
    const [x, y, w, h] = PlanBounds.of(plan);
    return [x - 3, y - 3, w + 6, h + 6];
  }
  // here: the room the company is in, lit by its lantern.
  picture(here?: string): Picture {
    const { sheet: { wide, tall, from } } = this;
    return { wide, tall, rgba: new Raised(this, this.lamplight.lantern(this.plan, here)).rgba,
      box: [from.left, from.top, from.across, from.down] };
  }
}
