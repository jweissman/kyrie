import type { Colour } from './brush';
import { Dice } from './dice';
import { Solid } from './solid';
import type { Vertex } from './surface';
import { ThingBrush } from './thing-brush';

export type Leaves = readonly [shade: Colour, sun: Colour];
const tau = Math.PI * 2;

// A bough ends in a mass of leaves, with smaller sprays catching the light above it.
// The little fans have a broken edge and a dark underside. Air between boughs stays open.
export class Foliage extends Solid {
  // Finer foliage uses more draws. Keep them separate so the limbs stay put as the map is enlarged.
  protected readonly leaves = new Dice(Math.floor(this.it.dice.next() * 0x100000000));
  protected get fine(): boolean { return this.by.on.unit * this.scale >= 21; }
  protected tuft(at: Vertex, r: number, leaves: Leaves, ...[flat = 0.78, sun = 1]: [number?, number?]): void {
    const [x, y, z] = at, dice = this.leaves, [dark, light] = leaves;
    this.fan(at, r * 0.94, flat, ThingBrush.between(dark, light, 0.12 * sun));
    const n = this.fine ? 12 : 7;
    for (let i = 0; i < n; i++) {
      const t = i * 2.4, far = Math.sqrt(1 - i / n), a = far * Math.cos(t), b = far * Math.sin(t);
      const h = 0.19 + 0.72 * Math.sqrt(1 - far * far);
      const value = Math.max(0, h * 0.85 - a * 0.31 - b * 0.09 + dice.either(0.14));
      const colour = ThingBrush.between(dark, light, value * sun);
      const centre: Vertex = [x + r * 0.73 * a, y + r * 0.64 * b, z + r * flat * (h - 0.32)];
      const size = r * dice.between(0.32, 0.51) * (this.fine ? 1 : 1.25);
      this.fan(centre, size, flat, colour);
      if (this.fine) { this.sprigs(centre, size, flat, colour); }
    }
  }
  private fan([x, y, z]: Vertex, r: number, flat: number, colour: Colour): void {
    const dice = this.leaves, n = this.fine ? 12 : 7;
    const top = this.point(x - 0.15 * r, y, z + r * flat * 0.83), low = this.point(x, y, z - r * flat * 0.61);
    const under = ThingBrush.of3(colour, 0.6);
    let first: Vertex, last: Vertex;
    for (let i = 0; i <= n; i++) {
      const t = i * tau / n, d = r * dice.between(0.74, 1.1);
      const next = i === n ? first! : this.point(x + d * Math.cos(t), y + d * 0.84 * Math.sin(t),
        z + flat * r * dice.either(0.29));
      if (!i) { first = next; } else {
        this.surface.triangle(colour, top, last!, next);
        this.surface.triangle(under, low, last!, next);
      }
      last = next;
    }
  }
  private sprigs([x, y, z]: Vertex, r: number, flat: number, colour: Colour): void {
    const dice = this.leaves;
    for (let i = 0; i < 8; i++) {
      const t = i * tau / 8 + dice.either(0.25), u = Math.cos(t), v = Math.sin(t);
      const d = dice.between(0.4, 1.1), h = z + r * flat * (1.02 - 0.73 * d);
      const a = x + u * d * r, b = y + v * d * r, w = r * 0.19;
      this.surface.triangle(ThingBrush.of3(colour, dice.between(1, 1.32)),
        this.point(a + w * v, b - w * u, h), this.point(a - w * v, b + w * u, h),
        this.point(a + r * (0.51 * u - 0.15), b + r * 0.42 * v, h + r * dice.either(0.44)));
    }
  }
  protected flower([x, y, z]: Vertex, c: Colour, r: number): void {
    const at = this.point(x, y, z);
    for (let i = 0; i < 5; i++) {
      const a = i * tau / 5, u = r * Math.sin(a), v = r * Math.sin(a + 1);
      this.surface.triangle(c, at, this.point(x + r * Math.cos(a), y - u * 0.58, z + u * 0.64),
        this.point(x + r * Math.cos(a + 1), y - v * 0.58, z + v * 0.64 + r * 0.26));
    }
    if (r > 6) { this.orb([252, 165, 42], x, y + 1, z + 1, r * 0.33); }
  }
  // A blade folded along the midrib.
  protected blade(colour: Colour, base: Vertex, tip: Vertex, width: number): void {
    const [x, y, z] = base, dx = tip[0] - x, dy = tip[1] - y, w = width / (Math.hypot(dx, dy) || 1);
    const a = this.point(...base), b = this.point(...tip);
    for (const side of [-w, w]) {
      const h = z * 0.54 + tip[2] * 0.46 - width * 0.55;
      const mid = this.point(x + dx * 0.46 - side * dy, y + dy * 0.46 + side * dx, h);
      this.surface.triangle(colour, a, mid, b);
    }
  }
}
