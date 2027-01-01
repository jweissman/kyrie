import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';
import { ThingBrush, type Placed } from './thing-brush';

const chalk: Colour = [199, 186, 152], root: Colour = [97, 63, 36], mid: Colour = [139, 100, 65];

export class Undergrowth extends Solid {
  private static readonly pieces = ['rock', 'rubble', 'spike', 'roots', 'mushroom', 'bones', 'fallen'] as const;
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const piece = this.pieces.find(p => p === kind);
    if (!piece) { return false; }
    const f = new Undergrowth(it, by);
    f[piece]();
    f.finish();
    return true;
  }
  private fallen(): void {
    const [w] = this.align(), r = Math.min(31, w * 0.12), len = w / 6 - 3;
    for (const x of [-w / 3, 0, w / 3]) {
      const y = this.it.dice.either(9), c = this.it.face;
      this.rod(c, r, [x - len, y, r], [x + len, y, r]);
      this.rod(ThingBrush.of3(c, 0.8), r + 2, [x - len, y, r], [x - len + 4, y, r]);
      for (const s of [-1, 0, 1]) {
        this.rod(ThingBrush.of3(c, 1.2), 2, [x - len + 4, y + r * s * 0.75, r * (s ? 1.65 : 2)],
          [x + len, y + r * s * 0.75, r * (s ? 1.65 : 2)]);
      }
    }
  }
  private rock(): void {
    this.scale = Math.min(this.it.box[2], this.it.box[3]);
    this.crag([-5, -6, 0], 39, 47);
    this.crag([26, 24, 0], 15, 13);
  }
  private rubble(): void {
    this.crag([-8, -9, 0], 21, 28);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9, r = this.it.dice.between(6, 14);
      this.crag([31 * Math.cos(a), 30 * Math.sin(a), 0], r, r * 1.15);
    }
  }
  private spike(): void {
    this.crag([-8, -9, 0], 30, this.it.dice.between(74, 107), 0.025);
    this.crag([21, 15, 0], 19, 53, 0.03);
    this.crag([-19, 24, 0], 13, 25, 0.1);
  }
  private crag([x, y, z]: Vertex, r: number, h: number, taper = 0.54): void {
    const { dice, face } = this.it;
    const c = ThingBrush.of3(face, dice.between(0.77, 0.95)), lean = dice.either(r * 0.24);
    const a: Vertex[] = [], b: Vertex[] = [];
    for (let i = 0; i < 7; i++) {
      const t = i * 2 * Math.PI / 7 + dice.either(0.2), f = r * dice.between(0.82, 1.08);
      const u = Math.cos(t) * f, v = Math.sin(t) * f;
      a.push(this.point(x + u, y + v, z));
      b.push(this.point(x + lean + taper * u, y + taper * v, z + h * dice.between(0.64, 0.95)));
    }
    const top = this.point(x + lean, y, z + h);
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7;
      this.surface.triangle(c, a[i]!, a[j]!, b[j]!);
      this.surface.triangle(c, a[i]!, b[i]!, b[j]!);
      this.surface.triangle(c, b[i]!, b[j]!, top);
    }
  }
  private mushroom(): void {
    for (const [x, y, h, r] of [[-14, -10, 42, 23], [20, 3, 28, 17], [-8, 27, 17, 12]] as const) {
      this.rod(chalk, r / 3, [x, y, 1], [x, y, h], r * 0.22);
      this.turn(chalk, x, y, h - 6, 3, h - 3, r, h, r);
      this.turn([175, 72, 40], x, y, h, r, h + 6, r * 0.78, h + 10, r * 0.41, h + 11, 0);
      for (let i = 0; i < 3; i++) {
        this.orb(chalk, x + r * 0.5 * Math.cos(2 * i), y + r * 0.5 * Math.sin(2 * i), h + 9, 2.8, 2.8, 1);
      }
    }
  }
  private roots(): void {
    for (const s of [-1, 0, 1]) {
      let tip: Vertex = [s * 8, -41, 11];
      for (let j = 0; j < 5; j++) {
        const r = 8 - j * 1.4, x = s * (12 + j * 5) + this.it.dice.either(9);
        const next: Vertex = [x, tip[1] + 16, r];
        this.rod(j === 0 ? mid : root, r, tip, next, r - 1.2);
        if (j % 2) { this.rod(mid, r * 0.67, tip, [x + (s || 1) * 11, next[1] + 6, 1], 0.6); }
        tip = next;
      }
    }
  }
  private bones(): void {
    this.angle = this.it.dice.either(0.53);
    for (const [x, y, u, v, z] of [[-27, -24, 12, 30, 5], [-25, 21, 28, -9, 10], [4, -29, 31, 15, 14]] as const) {
      this.rod(chalk, 3, [x, y, z], [u, v, z]);
      for (const s of [-3, 3]) {
        this.orb(chalk, x + s, y, z, 4);
        this.orb(chalk, u + s, v, z, 4);
      }
    }
  }
}
