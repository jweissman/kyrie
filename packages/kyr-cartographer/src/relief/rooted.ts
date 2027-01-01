import { Chance } from '../chance';
import type { FloorPlan, Point } from '../plan-types';
import { Crown } from '../tree/crown';
import { Leaves } from '../tree/leaves';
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
  private static readonly day: Colour = [1.25, 1.05, 0.66];
  private static readonly about = 3;
  private readonly light: { lamps: Coarse; day: readonly { light: Coarse; colour: Colour }[] };
  private constructor(private readonly rgba: Uint8ClampedArray, private readonly of: PlanRelief,
    private readonly laid: Laid, private readonly at: Point) {
    const { sheet: { wide, unit }, lamps, moon } = of;
    this.light = { lamps: new Coarse(lamps, unit / 4, wide),
      day: moon.map(({ field, colour }) => ({ light: new Coarse(field, unit / 4, wide), colour })) };
  }
  static over(rgba: Uint8ClampedArray, of: PlanRelief): void {
    const { plan: { shapes }, sheet: { wide, tall, unit, from }, seen: [left, top, across, down] } = of;
    // No farther about what is seen of it than a root's shadow falls and the earth by it goes.
    const { about } = Rooted, [l0, t0] = [Math.max(0, left - from.left - about), Math.max(0, top - from.top - about)];
    const [r, f] = [Math.min(wide / unit, left + across - from.left + about),
      Math.min(tall / unit, top + down - from.top + about)];
    for (const tree of shapes?.trees ?? []) {
      const [x, y] = tree.at, far = Math.ceil(Math.max(0.58 * tree.crown[0], 0.58 * tree.crown[1], 3 * tree.trunk));
      const l = Math.max(l0, Math.floor(x - far - from.left)), t = Math.max(t0, Math.floor(y - far - from.top));
      const w = Math.min(r, x + far - from.left) - l, h = Math.min(f, y + far - from.top) - t;
      if (w <= 0 || h <= 0) { continue; }
      const laid = { wide: Math.floor(w * unit), tall: Math.floor(h * unit), unit, left: from.left + l,
        top: from.top + t };
      new Rooted(rgba, of, laid, [l * unit, t * unit]).painted(TreeRoots.of(tree));
    }
  }
  // How much of the light is left at a place under a crown; and under all there are on a floor.
  private static under(over: Crown, x: number, y: number): number {
    return 1 - 0.36 * Math.min(1, Math.max(0, (1.06 - over.far(x - 1.6, y - 2.4)) * 5));
  }
  static crowns({ shapes }: FloorPlan): Crown[] { return Crown.over(shapes?.trees).map(tree => new Crown(tree)); }
  static shade(crowns: readonly Crown[], x: number, y: number): number {
    return crowns.reduce((all, over) => all * this.under(over, x, y), 1);
  }
  // The day comes down through a great crown in small rounds of light that run together where the leaves are thin, and
  // at its edge it is not kept off at all.
  static dappled(sheet: Sheet): Fallen[] {
    const { plan: { shapes }, from: { left, top, across, down } } = sheet, fine = 4;
    return Crown.over(shapes?.trees).map(tree => {
      // Each round is told from the foot of the tree, so that it stays when the plan about that grows.
      const { key, at: [ox, oy] } = tree, crown = new Crown(tree), chance = new Chance(`day ${key}`);
      const dark = new Field(across * fine, down * fine, 1), cell = 0.62;
      for (let j = Math.floor((top - oy - 1) / cell); j * cell < top - oy + down + 1; j++) {
        for (let i = Math.floor((left - ox - 1) / cell); i * cell < left - ox + across + 1; i++) {
          const x = (i + chance.at(i, j, 1)) * cell, y = (j + chance.at(i, j, 2)) * cell;
          const off = crown.far(x + ox, y + oy);
          const open = 1.05 * chance.field(x, y, { across: 5, which: 4 }) ** 1.6 + 0.35 * off ** 3;
          if (off > 1.25 || chance.at(i, j, 3) > open) { continue; }
          this.round(dark, [(x + ox - left) * fine, (y + oy - top) * fine],
            [(0.3 + 0.55 * chance.at(i, j, 5) ** 2) * fine, 0.5 + 0.5 * chance.at(i, j, 6)]);
        }
      }
      for (let j = 0, s = 0; j < dark.tall; j++) {
        for (let i = 0; i < dark.wide; i++, s++) {
          const off = crown.far(left + (i + 0.5) / fine, top + (j + 0.5) / fine);
          dark.at[s] = off > 1.25 ? 0 : (0.13 + 0.8 * (1 - dark.at[s]!)) * Math.min(1, (1.25 - off) * 2.4);
        }
      }
      return { field: dark.blurred(1, 1), colour: this.day };
    });
  }
  // One round of light, so far across and so strong, soft at its edge: it takes its share of what dark is left.
  private static round({ at, wide, tall }: Field, [x, y]: Point, [r, much]: Point): void {
    for (let j = Math.max(0, Math.floor(y - r - 1)); j < Math.min(tall, y + r + 1); j++) {
      for (let i = Math.max(0, Math.floor(x - r - 1)); i < Math.min(wide, x + r + 1); i++) {
        const near = (r - Math.hypot(i + 0.5 - x, j + 0.5 - y)) / 1.6 + 0.5;
        at[j * wide + i]! *= 1 - much * Math.min(1, Math.max(0, near));
      }
    }
  }
  private painted(roots: TreeRoots): void {
    const { laid: { wide, tall, unit } } = this, limbs = new Limbs(roots, this.laid), on = new Field(wide, tall);
    this.heaved(roots);
    const { rgba: down } = Leaves.fallen(roots.tree, this.laid);
    for (let s = 0; s < on.at.length; s++) { on.at[s] = limbs.high[s]! > 0 ? limbs.rgba[s * 4 + 3]! : 0; }
    const near = on.blurred(unit * 0.42), dark = on.blurred(unit * 0.22, 1), chance = new Chance(roots.tree.key);
    const { rgba, at: [ax, ay], of: { sheet } } = this, { earth } = Rooted, off = Math.round(unit * 0.32);
    const [over] = Crown.over([roots.tree]).map(tree => new Crown(tree));
    const lit = [0, 0, 0], [ox, oy] = roots.tree.at;
    for (let y = 0, s = 0; y < tall; y++) {
      this.read(y + ay);
      for (let x = 0; x < wide; x++, s++) {
        const solid = limbs.rgba[s * 4 + 3]!, soft = near.at[s]!;
        const leaf = down[s * 4 + 3]! && !this.hidden((y + ay) * sheet.wide + x + ax) ? down[s * 4 + 3]! : 0;
        const p = ((y + ay) * sheet.wide + x + ax) * 4;
        const u = this.laid.left + x / unit, v = this.laid.top + y / unit;
        // All that is under the crown is in its shade, whatever stands there; it falls a little to the right and down.
        const dim = over ? Rooted.under(over, u, v) : 1;
        for (let k = 0; k < 3; k++) { rgba[p + k] = rgba[p + k]! * dim; }
        if (soft < 0.02 && !solid && !leaf) { continue; }
        this.lit(x + ax, lit);
        const rough = chance.field(u - ox, v - oy, { across: 0.4 }) - 0.5;
        const bare = Math.min(1, Math.max(0, (soft + 0.34 * rough - 0.26) * 6));
        const shade = 1 - 0.62 * (y >= off && x >= off ? dark.at[s - off * wide - off]! : 0);
        for (let k = 0; k < 3; k++) {
          const soil = earth[k as 0] * (0.8 + 0.5 * chance.field(u - ox, v - oy, { across: 0.12, which: 4 })) * lit[k]!;
          const ground = rgba[p + k]! * (1 - bare) + soil * bare;
          const floor = (ground * (1 - leaf) + down[s * 4 + k]! * lit[k]! * leaf) * shade;
          rgba[p + k] = floor * (1 - solid) + limbs.rgba[s * 4 + k]! * lit[k]! * (0.4 + 0.6 * dim) * solid;
        }
      }
    }
  }
  // Whether the floor at a point is hidden by a wall or a pier that stands before it.
  private hidden(s: number): boolean {
    const { walls: { high }, sheet: { wide, unit, wall } } = this.of, step = Math.max(1, unit >> 3);
    for (let k = 0; k <= wall.pier * unit; k += step) { if (high[s + k * wide]! > k) { return true; } }
    return false;
  }
  private read(y: number): void { this.light.lamps.read(y); for (const { light } of this.light.day) { light.read(y); } }
  private lit(x: number, out: number[]): void {
    const { light: { lamps, day }, of: { sheet: { stone: { air, lamp } } } } = this;
    for (let k = 0; k < 3; k++) {
      let sun = 0;
      for (let i = 0; i < day.length; i++) { sun += day[i]!.light.row[x]! * day[i]!.colour[k as 0]; }
      const all = air[k]! + lamps.row[x]! * lamp[k]! + sun;
      out[k] = all <= 1 ? all : 1 + 0.75 * (all - 1) / (all - 0.1);
    }
  }
  // Past where a root goes under, the flags lie up against each other over it, lit on the one side, and are cracked
  // along the top.
  private heaved({ heaved, tree: { at: [ox, oy], key } }: TreeRoots): void {
    const { rgba, at: [ax, ay], laid: { unit, left, top, wide, tall }, of: { sheet } } = this;
    const chance = new Chance(`crack ${key}`);
    const last = new Field(wide, tall);
    for (const line of heaved) {
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!].map(([x, y]: Place): Point =>
          [(x + ox - left) * unit, (y + oy - top) * unit]) as [Point, Point];
        const reach = line[i]![2] * 1.9 * unit, [dx, dy] = [b[0] - a[0], b[1] - a[1]], long = Math.hypot(dx, dy) || 1;
        const share = 1 - i / line.length, slope = (dy * -0.64 + dx * -0.77) / long;
        const [l, r] = [Math.floor(Math.min(a[0], b[0]) - reach), Math.min(wide, Math.max(a[0], b[0]) + reach)];
        const [t0, f] = [Math.floor(Math.min(a[1], b[1]) - reach), Math.min(tall, Math.max(a[1], b[1]) + reach)];
        for (let y = Math.max(0, t0); y < f; y++) {
          for (let x = Math.max(0, l); x < r; x++) {
            const px = x + 0.5 - a[0], py = y + 0.5 - a[1], t = (px * dx + py * dy) / (long * long);
            if (t < 0 || t >= 1) { continue; }
            const u = (x / unit + left - ox) * 3, v = (y / unit + top - oy) * 3;
            const wave = (chance.field(u, v, { across: 1 }) - 0.5) * 0.3 * unit;
            const side = (px * dy - py * dx) / long + wave, off = Math.abs(side) / reach, s = y * wide + x;
            if (off >= 1 || last.at[s]) { continue; }
            last.at[s] = 1;
            const crack = Math.min(1, Math.max(0, 0.07 * unit * share + 0.6 - Math.abs(side)));
            const tone = (1 + Math.sign(side) * slope * 0.5 * share * (1 - off) * Math.min(1, off * 5))
              * (1 - 0.8 * crack);
            const p = ((y + ay) * sheet.wide + x + ax) * 4;
            for (let k = 0; k < 3; k++) { rgba[p + k] = rgba[p + k]! * tone; }
          }
        }
      }
    }
  }
}
