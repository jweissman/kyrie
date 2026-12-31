import { Chance } from '../chance';
import type { Point } from '../plan-types';
import { Limbs, type Laid } from '../tree/limbs';
import type { Place } from '../tree/tree-grown';
import { TreeRoots } from '../tree/tree-roots';
import type { Colour } from './brush';
import { Coarse } from './coarse';
import { Field } from './field';
import type { Fallen } from './moonlight';
import type { PlanRelief } from './plan-relief';
import type { Sheet } from './sheet';

// Where a great tree comes up through a floor: its trunk and roots, the raw earth about them, their shadow, and the
// paving that they have pushed up and cracked. It is painted over the floor when that is done, and in the same light.
export class Rooted {
  private static readonly earth: Colour = [66, 50, 38];
  private static readonly day: Colour = [0.95, 0.8, 0.5];
  // How far from the middle of the trunk any of it comes, for each square that the trunk is through.
  private static readonly far = 2.9;
  private readonly light: { lamps: Coarse; day: readonly { light: Coarse; colour: Colour }[] };
  private constructor(private readonly rgba: Uint8ClampedArray, private readonly of: PlanRelief,
    private readonly laid: Laid, private readonly at: Point) {
    const { sheet: { wide, unit }, lamps, moon } = of;
    this.light = { lamps: new Coarse(lamps, unit / 4, wide), day: moon.map(({ field, colour }) => ({ light: new Coarse(field, unit / 4, wide), colour })) };
  }
  static over(rgba: Uint8ClampedArray, of: PlanRelief): void {
    const { plan: { shapes }, sheet: { wide, tall, unit, from } } = of;
    for (const tree of shapes?.trees ?? []) {
      const far = Math.ceil(tree.trunk * this.far), [x, y] = tree.at;
      const l = Math.max(0, Math.floor(x - far - from.left)), t = Math.max(0, Math.floor(y - far - from.top));
      const w = Math.min(wide / unit, x + far - from.left) - l, h = Math.min(tall / unit, y + far - from.top) - t;
      if (w <= 0 || h <= 0) { continue; }
      const laid = { wide: Math.floor(w * unit), tall: Math.floor(h * unit), unit, left: from.left + l, top: from.top + t };
      new Rooted(rgba, of, laid, [l * unit, t * unit]).painted(TreeRoots.of(tree));
    }
  }
  // The day comes down through a great crown in patches that run together, and at its edge it is not kept off at all.
  static dappled(sheet: Sheet): Fallen[] {
    const { plan: { shapes }, from: { left, top, across, down } } = sheet, fine = 4;
    return (shapes?.trees ?? []).map(({ key, at: [cx, cy], crown: [w, h] }) => {
      const field = new Field(across * fine, down * fine), chance = new Chance(`day ${key}`);
      for (let j = 0, s = 0; j < field.tall; j++) {
        for (let i = 0; i < field.wide; i++, s++) {
          const [x, y] = [left + (i + 0.5) / fine, top + (j + 0.5) / fine], far = Math.hypot((x - cx) / w, (y - cy) / h) * 2;
          if (far > 1.25) { continue; }
          // Small lights run together where the leaves are thin, and hardly any come where they are thick.
          const thin = chance.field(x, y, { across: 6, which: 3 }), leaf = 0.6 * chance.field(x + y * 0.3, y, { across: 0.9, which: 1 })
            + 0.4 * chance.field(x, y - x * 0.4, { across: 0.45, which: 2 });
          const gap = Math.min(1, Math.max(0, (leaf - 0.74 + 0.36 * thin + 0.16 * far) * 3.6));
          field.at[s] = (0.12 + 0.8 * gap * gap * (3 - 2 * gap)) * Math.min(1, (1.25 - far) * 2.4);
        }
      }
      return { field, colour: this.day };
    });
  }
  private painted(roots: TreeRoots): void {
    const { laid: { wide, tall, unit } } = this, limbs = new Limbs(roots, this.laid), on = new Field(wide, tall);
    this.heaved(roots);
    for (let s = 0; s < on.at.length; s++) { on.at[s] = limbs.high[s]! > 0 ? limbs.rgba[s * 4 + 3]! : 0; }
    const near = on.blurred(unit * 0.42), dark = on.blurred(unit * 0.22, 1), chance = new Chance(roots.tree.key);
    const { rgba, at: [ax, ay], of: { sheet } } = this, { earth } = Rooted, off = Math.round(unit * 0.32);
    const lit = [0, 0, 0];
    for (let y = 0, s = 0; y < tall; y++) {
      this.read(y + ay);
      for (let x = 0; x < wide; x++, s++) {
        const solid = limbs.rgba[s * 4 + 3]!, soft = near.at[s]!;
        if (soft < 0.02 && !solid) { continue; }
        this.lit(x + ax, lit);
        const p = ((y + ay) * sheet.wide + x + ax) * 4, [u, v] = [this.laid.left + x / unit, this.laid.top + y / unit];
        const bare = Math.min(1, Math.max(0, (soft + 0.34 * (chance.field(u, v, { across: 0.4 }) - 0.5) - 0.26) * 6));
        const over = 1 - 0.62 * (y >= off && x >= off ? dark.at[s - off * wide - off]! : 0);
        for (let k = 0; k < 3; k++) {
          const soil = earth[k as 0] * (0.8 + 0.5 * chance.field(u, v, { across: 0.12, which: 4 })) * lit[k]!;
          const floor = (rgba[p + k]! * (1 - bare) + soil * bare) * over;
          rgba[p + k] = floor * (1 - solid) + limbs.rgba[s * 4 + k]! * lit[k]! * solid;
        }
      }
    }
  }
  private read(y: number): void { this.light.lamps.read(y); for (const { light } of this.light.day) { light.read(y); } }
  private lit(x: number, out: number[]): void {
    const { light: { lamps, day }, of: { sheet: { stone: { air, lamp } } } } = this;
    for (let k = 0; k < 3; k++) {
      const all = air[k]! + lamps.row[x]! * lamp[k]! + day.reduce((sum, { light: { row }, colour }) => sum + row[x]! * colour[k]!, 0);
      out[k] = all <= 1 ? all : 1 + 0.75 * (all - 1) / (all - 0.1);
    }
  }
  // Past where a root goes under, the flags lie up against each other over it, lit on the one side, and are cracked along
  // the top.
  private heaved({ heaved, tree: { at: [ox, oy], key } }: TreeRoots): void {
    const { rgba, at: [ax, ay], laid: { unit, left, top, wide, tall }, of: { sheet } } = this, chance = new Chance(`crack ${key}`);
    const last = new Field(wide, tall);
    for (const line of heaved) {
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!].map(([x, y]: Place): Point => [(x + ox - left) * unit, (y + oy - top) * unit]) as [Point, Point];
        const reach = line[i]![2] * 1.5 * unit, [dx, dy] = [b[0] - a[0], b[1] - a[1]], long = Math.hypot(dx, dy) || 1;
        const share = 1 - i / line.length, slope = (dy * -0.64 + dx * -0.77) / long;
        for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - reach)); y < Math.min(tall, Math.max(a[1], b[1]) + reach); y++) {
          for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - reach)); x < Math.min(wide, Math.max(a[0], b[0]) + reach); x++) {
            const [px, py] = [x + 0.5 - a[0], y + 0.5 - a[1]], t = (px * dx + py * dy) / (long * long);
            if (t < 0 || t >= 1) { continue; }
            const wave = (chance.field((x / unit + left) * 3, (y / unit + top) * 3, { across: 1 }) - 0.5) * 0.3 * unit;
            const side = (px * dy - py * dx) / long + wave, off = Math.abs(side) / reach, s = y * wide + x;
            if (off >= 1 || last.at[s]) { continue; }
            last.at[s] = 1;
            const crack = Math.min(1, Math.max(0, 0.07 * unit * share + 0.6 - Math.abs(side)));
            const tone = (1 + Math.sign(side) * slope * 0.55 * share * (1 - off) * Math.min(1, off * 5)) * (1 - 0.8 * crack);
            const p = ((y + ay) * sheet.wide + x + ax) * 4;
            for (let k = 0; k < 3; k++) { rgba[p + k] = rgba[p + k]! * tone; }
          }
        }
      }
    }
  }
}
