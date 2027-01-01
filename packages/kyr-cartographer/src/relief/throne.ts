import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';
import { ThingBrush, type Placed } from './thing-brush';

const gold: Colour = [206, 160, 74], light: Colour = [240, 204, 122], deep: Colour = [150, 104, 46];
const wine: Colour = [138, 34, 46], dark: Colour = [92, 24, 34], sunny: Colour = [330, 286, 180];

// The seat of a king: on two steps, the lower worn hollow where all who came went up; its back high, and on that the
// sun.
export class Throne extends Solid {
  static paint(it: Placed, by: ThingBrush): void {
    const of = new Throne(it, by);
    of.steps(); of.seat(); of.back(); of.sun([0, -24, 168], 15);
    of.finish();
  }
  private steps(): void {
    const { it: { box: [, , w, h], face } } = this, { of3 } = ThingBrush, stone = of3(face, 1.06);
    const pale = of3(face, 1.2);
    const [long, broad] = [w * 100 - 12, h * 100 - 12], hollow = Math.min(120, long * 0.42), side = (long - hollow) / 2;
    for (const s of [-1, 1]) { this.block(stone, s * (hollow + side) / 2, 0, 0, side, broad, 16); }
    // Each course of it a little lower to the middle, and paler, where the feet have been.
    for (let i = 0; i < 6; i++) {
      const off = Math.abs(i - 2.5) / 2.5;
      const [cx, wide] = [(i - 2.5) * hollow / 6, hollow / 6 + 0.4];
      this.block(of3(face, 1.24 - 0.14 * off), cx, 0, 0, wide, broad, 11.5 + 4 * off ** 2);
    }
    this.block(pale, 0, -broad * 0.11, 15, long * 0.72, broad * 0.66, 15);
  }
  private seat(): void {
    this.block(deep, 0, 4, 30, 104, 66, 8); this.block(gold, 0, 4, 38, 98, 60, 24);
    this.block(light, 0, 35, 56, 98, 2, 5); this.block(wine, 0, 5, 62, 74, 54, 8);
    for (const s of [-1, 1]) {
      // A lion's foot at each corner would be too small to be seen: a ball does for it.
      this.orb(light, s * 46, 32, 35, 7); this.block(gold, s * 45, 2, 62, 12, 58, 20);
      this.block(light, s * 45, 3, 82, 16, 62, 5); this.orb(light, s * 45, 33, 86, 9);
    }
  }
  // It goes up to a point, and a post on either hand of it ends in a ball.
  private back(): void {
    const foot = 30, [front, rear] = [-25, -35];
    this.block(gold, 0, -30, foot, 92, 10, 126); this.block(dark, 0, -25.5, 70, 68, 2, 74);
    for (const s of [-1, 1]) {
      this.block(deep, s * 48, -30, foot, 10, 13, 138); this.orb(light, s * 48, -30, 174, 8);
      this.block(light, s * 35, -24.5, 68, 3, 2, 80);
    }
    const [left, right, peak] = [[-46, 156], [46, 156], [0, 216]] as const;
    for (const y of [front, rear]) {
      this.surface.triangle(gold, this.point(left[0], y, left[1]), this.point(right[0], y, right[1]),
        this.point(peak[0], y, peak[1]));
    }
    this.surface.triangle(dark, this.point(-37, front + 0.8, 153), this.point(37, front + 0.8, 153),
      this.point(0, front + 0.8, 206));
    for (const [x, z] of [left, right]) {
      const [a, b] = [this.point(x, front, z), this.point(x, rear, z)];
      const [c, d] = [this.point(peak[0], front, peak[1]), this.point(peak[0], rear, peak[1])];
      this.surface.triangle(light, a, b, c); this.surface.triangle(light, b, d, c);
    }
    this.orb(light, 0, -30, 218, 7);
  }
  // A round face and eight rays, standing out of what it is on.
  private sun([x, y, z]: Vertex, r: number): void {
    for (let i = 0; i < 8; i++) {
      const at = i * Math.PI / 4, half = 0.24;
      const [a, b, tip] = [[at - half, r], [at + half, r], [at, r * (i % 2 ? 1.6 : 2)]].map(([t, far]) =>
        this.point(x + far! * Math.cos(t!), y + 2, z + far! * Math.sin(t!))) as [Vertex, Vertex, Vertex];
      this.surface.triangle(sunny, a, b, tip);
    }
    this.rod(deep, r, [x, y, z], [x, y + 3, z]); this.rod(sunny, r * 0.82, [x, y + 3, z], [x, y + 6, z]);
  }
}
