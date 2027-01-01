import type { WildPlant } from '../landscapes';
import type { Colour } from './brush';
import { Foliage } from './foliage';
import type { Vertex } from './surface';
import { ThingBrush } from './thing-brush';

const pine: Colour = [29, 86, 52], leaf: Colour = [77, 137, 55], lime: Colour = [171, 204, 76];
const straw: Colour = [204, 163, 69], pink: Colour = [232, 79, 153], honey: Colour = [255, 193, 63];

// Each tuft has a root. Leaves and the sprays of seed turn about the same stem.
export class WildPlants extends Foliage {
  paint(kind: WildPlant): void {
    this.align('either');
    this.scale = Math.min(this.it.box[2], this.it.box[3]);
    this[kind]();
    this.finish();
  }
  private bracken(): void {
    for (let i = 0; i < 8; i++) {
      const t = i * 2.4, u = Math.cos(t), v = Math.sin(t), r = this.it.dice.between(31, 44);
      let last: Vertex = [0, 0, 0];
      const n = this.fine ? 7 : 4;
      for (let j = 1; j <= n; j++) {
        const a = j / n, h = a * (88 - a * 56 + i * 3), x = a * r * u, y = a * r * v;
        const next: Vertex = [x, y, h], colour = ThingBrush.between(pine, lime, a * 0.82);
        this.rod(leaf, 1.4 - a * 0.7, last, next);
        const l = 15 - 11 * a;
        for (const s of [-l, l]) {
          this.blade(colour, next, [x + l * 0.65 * u - s * v, y + l * 0.65 * v + s * u, h + 5], 4 - a);
        }
        last = next;
      }
    }
  }
  private pricklypear(): void {
    for (const [x, y, z, r] of [[0, 0, 22, 18], [-18, 0, 48, 15], [16, 3, 55, 16], [-26, 0, 75, 12],
      [3, 3, 83, 13], [30, -6, 80, 11], [-8, 12, 36, 10]] as const) {
      this.orb(z > 70 ? [116, 166, 78] : [55, 128, 85], x, y, z, r, 8, r * 1.53);
      if (this.fine) {
        for (let i = -1; i <= 1; i++) {
          for (const side of [-1, 1]) { this.orb(straw, x + i * r * 0.52, y + side * 7, z + i * 4, 1.3); }
        }
      }
      if (z > 70) {
        this.orb([202, 42, 70], x, y, z + r * 1.54, 5, 5, 7);
        this.flower([x, y, z + r * 1.54 + 7], honey, 7);
      }
    }
  }
  private heather(): void {
    for (let i = 0; i < 12; i++) {
      const t = i * 2.4, r = 9 * Math.sqrt(i), x = r * Math.cos(t), y = r * Math.sin(t);
      const h = this.it.dice.between(16, 31);
      this.tuft([x, y, 11], 14, [pine, [125, 131, 54]], 0.96);
      this.rod(pine, 1.8, [x, y, 10], [x, y, h + 13]);
      for (let j = 0; j < 4; j++) {
        this.flower([x + 3 * Math.sin(j * 2), y, h + 4 * j], j < 2 ? [155, 65, 151] : [251, 158, 221], 5);
      }
    }
  }
  private fireweed(): void {
    for (let i = 0; i < 7; i++) {
      const t = 2.4 * i, x = 25 * Math.cos(t), y = 20 * Math.sin(t), h = 105 - i * 8;
      this.rod([137, 65, 44], 1.5, [x, y, 0], [x, y, h], 0.5);
      for (let j = 0; j < 12; j++) {
        const u = Math.cos(2.4 * j + i), v = Math.sin(2.4 * j + i), z = (j + 1) * h / 13;
        if (j < 7) { this.blade(j % 2 ? leaf : pine, [x, y, z], [x + u * 19, y + v * 19, z + 11], 4); }
        else { this.flower([x + u * 4, y + v * 4, z], j < 10 ? pink : [255, 177, 199], 6); }
      }
    }
  }
  private reeds(): void {
    for (let i = 0; i < 28; i++) {
      const t = i * 2.4, x = Math.cos(t) * 40, y = Math.sin(t) * 40;
      this.blade(ThingBrush.between(pine, lime, i / 32), [x / 3, y / 3, 0],
        [x, y, this.it.dice.between(18, 61)], 4);
    }
  }
  private bulrush(): void {
    this.reeds();
    for (let i = 0; i < 7; i++) {
      const t = 2.4 * i, x = Math.cos(t) * 31, y = Math.sin(t) * 24, h = this.it.dice.between(55, 88);
      this.rod(straw, 1.3, [x / 2, y / 2, 0], [x, y, h + 11]);
      this.rod([120, 62, 32], 4.6, [x * 0.91, y * 0.91, h - 12], [x, y, h + 5], 4.1);
    }
  }
  private iris(): void {
    this.reeds();
    for (let i = 0; i < 5; i++) {
      const t = i * 2.4, x = 26 * Math.cos(t), y = 21 * Math.sin(t), z = 81 - i * 7;
      this.rod(leaf, 2, [x * 0.5, y * 0.5, 0], [x, y, z]);
      for (let j = 0; j < 3; j++) {
        const a = j * Math.PI * 2 / 3 + i, u = Math.cos(a), v = Math.sin(a);
        this.blade([103, 74, 202], [x, y, z], [x + u * 14, y + v * 14, z - 8], 7);
        this.blade([191, 171, 254], [x, y, z], [x - u * 6, y - v * 6, z + 11], 5);
      }
      this.flower([x, y, z + 2], honey, 4);
    }
  }
  private bamboo(): void {
    for (let i = 0; i < 5; i++) {
      const x = i * 11 - 22, y = 15 * Math.cos(i * 2.4), n = [5, 7, 6, 4, 6][i]!;
      for (let j = 0; j < n; j++) {
        const z = j * 20, u = x * (1 + j * 0.045), v = u + x * 0.045;
        this.rod(i % 2 ? leaf : pine, 3.6, [u, y, z], [v, y, z + 20]);
        this.rod(lime, 4, [v, y, z + 19], [v, y, z + 20.5]);
        if (j < n - 3) { continue; }
        for (const s of [-1, 0, 1]) {
          this.blade(s ? leaf : lime, [v, y, z + 19], [v + (j % 2 ? 22 : -22), y + s * 19, z + 15 + s * 6], 6);
        }
      }
    }
  }
  private glowcaps(): void {
    for (let i = 0; i < 8; i++) {
      const t = i * 2.4, r = Math.sqrt(i) * 12, x = r * Math.cos(t), y = r * Math.sin(t);
      const z = 78 - i * 9, a = 19 - i * 1.6;
      this.rod([156, 185, 170], 4, [x * 0.81, y * 0.81, 0], [x, y, z], 2.6);
      this.turn([176, 246, 223], x, y, z - 3, 2, z, a, z + 2, a);
      this.turn([42, 172, 177], x, y, z + 2, a, z + a * 0.67, a / 2, z + a * 0.75, 0);
      for (let j = 0; j < 4; j++) {
        this.orb([184, 255, 231], x + a * 0.49 * Math.cos(j * 1.6), y + a * 0.49 * Math.sin(j * 1.6),
          z + a * 0.64, 1.8);
      }
    }
    this.by.light(this.it.cx, this.it.cy, 0.42, 1.85);
  }
}
