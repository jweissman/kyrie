import type { FloorPlan, Made } from '../plan-types';
import { PlanSeams } from '../plan-seams';
import { PlanWalls } from '../plan-walls';
import { Brush, type Colour } from './brush';
import { Field } from './field';
import { Grain } from './grain';

// The stone of a floor: of its flags, of the tops of its walls, and of their faces; and what colour its lamps are, and
// the light that is everywhere.
export interface Stone { floor: Colour; rock: Colour; face: Colour; lamp: Colour; air: Colour }

// The paper a floor is painted on: how many points a square of the plan is across, which square it begins at, and all
// that is open of the floor, a point at a time.
export class Sheet {
  static readonly stones: Record<Made, Stone> = {
    built: { floor: [118, 107, 92], rock: [62, 57, 52], face: [118, 107, 92], lamp: [1, 0.66, 0.38],
      air: [0.82, 0.8, 0.82] },
    cut: { floor: [112, 98, 80], rock: [60, 52, 45], face: [112, 98, 80], lamp: [1, 0.66, 0.38],
      air: [0.82, 0.8, 0.82] },
    cave: { floor: [96, 84, 68], rock: [54, 47, 41], face: [96, 84, 68], lamp: [1, 0.66, 0.38],
      air: [0.82, 0.8, 0.82] } };
  readonly wide: number;
  readonly tall: number;
  readonly stone: Stone;
  readonly cave: boolean;
  // How much of each point is floor.
  readonly open: Field;
  constructor(readonly plan: FloorPlan, readonly unit: number,
    readonly from: { left: number; top: number; across: number; down: number }) {
    this.wide = Math.round(from.across * unit); this.tall = Math.round(from.down * unit);
    this.stone = Sheet.stones[plan.made]; this.cave = plan.made === 'cave';
    this.open = this.opened();
  }
  brush(): Brush { return new Brush(this.wide, this.tall, { unit: this.unit, left: this.from.left,
    top: this.from.top }); }
  // A plain row of the picture, to read a grain or a field into.
  row(): Float32Array { return new Float32Array(this.wide); }
  // Which square of the plan the first point of a row or a column is on; a square past its edge is none.
  square(x: number, y: number): number {
    const { plan: { width, height }, from: { left, top } } = this, i = x + left, j = y + top;
    return i < 0 || j < 0 || i >= width || j >= height ? -1 : j * width + i;
  }
  private opened(): Field {
    const brush = this.brush(), { plan, unit, cave } = this;
    for (const shape of PlanWalls.of(plan)) { brush.shape(shape, { colour: [0, 0, 0] }); }
    const whole = new Field(this.wide, this.tall);
    for (let s = 0; s < whole.at.length; s++) { whole.at[s] = brush.paint[s * 4 + 3]!; }
    if (plan.made === 'built') { return this.parted(whole); }
    // Rock that was cut or worn has no straight edge to it, and none that is quite the same twice.
    const rough = cave ? 1 : 0.35, soft = whole.blurred(unit * 0.16 * rough + 0.6), a = this.row(), b = this.row();
    const [large, small] = [Grain.of(unit * 0.9, 1), Grain.of(unit * 0.35, 2)];
    for (let y = 0; y < this.tall; y++) {
      large.read(y, a); small.read(y, b);
      for (let x = 0, s = y * this.wide; x < this.wide; x++, s++) {
        const v = soft.at[s]!;
        whole.at[s] = v <= 0.02 ? 0 : v >= 0.98 ? 1
          : Math.min(1, Math.max(0, (v - 0.5 + (a[x]! * 0.6 + b[x]! * 0.4 - 0.5) * 0.42 * rough) * 6 + 0.5));
      }
    }
    return this.parted(whole);
  }
  // With the rock put back between what lies side by side and is not joined.
  private parted(open: Field): Field {
    const seams = PlanSeams.of(this.plan);
    if (!seams.length) { return open; }
    const brush = this.brush();
    for (const seam of seams) { brush.shape(seam, { colour: [0, 0, 0] }); }
    for (let s = 0; s < open.at.length; s++) { open.at[s]! *= 1 - brush.paint[s * 4 + 3]!; }
    return open;
  }
}
