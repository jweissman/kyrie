import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';

const wood: Colour = [135, 66, 37], dark: Colour = [71, 39, 31], brass: Colour = [228, 161, 61];
const vellum: Colour = [248, 226, 179], ink: Colour = [54, 46, 45], red: Colour = [169, 45, 36];
const slate: Colour = [34, 68, 72], chalk: Colour = [217, 231, 209];

export class College extends Solid {
  paint(kind: 'slates' | 'carrel' | 'quadrant'): void {
    this.align();
    this[kind]();
    this.finish();
  }
  private circle(s: number, t: number): Vertex {
    return [42 + 26 * Math.cos(t), 9 * s, 105 + 26 * Math.sin(t)];
  }
  private slates(): void {
    for (const x of [-82, 82]) {
      this.block(dark, x, 0, 0, 13, 73, 7);
      this.block(wood, x, 0, 7, 9, 9, 158);
      this.rod(wood, 4, [x, -34, 6], [x, 0, 57]);
      this.orb(brass, x, 0, 166, 6);
    }
    this.block(wood, 0, 0, 50, 176, 12, 109, 3);
    for (const s of [-1, 1]) {
      this.block(slate, 0, 6 * s, 57, 159, 2, 95);
      const a: Vertex = [-65, 9 * s, 71], b: Vertex = [-31, 9 * s, 140], c: Vertex = [4, 9 * s, 71];
      this.rod(chalk, 1.8, a, b);
      this.rod(chalk, 1.8, b, c);
      this.rod(chalk, 1.8, c, a);
      this.rod(brass, 1.3, b, [-31, 9 * s, 71]);
      for (let i = 0; i < 24; i++) {
        this.rod(chalk, 1.7, this.circle(s, i * Math.PI / 12), this.circle(s, (i + 1) * Math.PI / 12));
      }
      this.rod(brass, 1.4, this.circle(s, 0.6), this.circle(s, 0.6 + Math.PI));
      this.block(wood, 0, 13 * s, 48, 179, 19, 6);
      this.block(chalk, 35, 16 * s, 54, 18, 4, 4);
      this.block(dark, -57, 16 * s, 54, 28, 12, 5);
      this.block(wood, -57, 16 * s, 59, 28, 12, 4);
      for (const x of [-74, 74]) {
        for (const z of [62, 145]) { this.orb(brass, x, 8 * s, z, 2.2); }
      }
    }
  }
  private carrel(): void {
    for (const x of [-87, 87]) {
      for (const y of [-34, 35]) { this.block(dark, x, y, 0, 10, 10, 118); }
      this.block(wood, x, 0, 62, 7, 75, 45);
      this.block(brass, x, 0, 107, 10, 80, 4);
    }
    this.block(wood, 0, -36, 18, 174, 7, 16);
    this.block(wood, 0, -36, 64, 174, 7, 49);
    this.block(dark, 0, -36, 113, 194, 12, 7);
    for (const x of [-57, 0, 57]) {
      this.block(dark, x, -31, 74, 48, 3, 32, 1);
      this.block(wood, x, -29, 78, 40, 2, 24);
    }
    this.block(wood, 0, 0, 55, 179, 86, 9);
    for (const x of [-25, 25]) {
      this.block(red, x, 6, 64, 49, 59, 6);
      this.block(vellum, x, 6, 70, 46, 54, 4);
      for (let i = 0; i < 6; i++) { this.block(i ? ink : red, x, i * 7 - 12, 74, i ? 31 : 18, 2, 1); }
    }
    this.block(red, 0, 14, 74, 3, 59, 1);
    this.block(red, 0, 44, 56, 4, 2, 19);
    this.orb(brass, 0, 44, 55, 3);
    for (const [i, c] of [slate, red, dark].entries()) {
      this.block(c, -66, -7, 64 + i * 9, 9, 33, 9, 1);
      this.block(brass, -66, 8, 65 + i * 9, 9, 3, 4);
    }
    this.turn(ink, 65, -7, 64, 10, 79, 9, 82, 5, 82, 0);
    this.rod(brass, 1, [65, -7, 80], [79, -19, 119]);
    this.rod(vellum, 6, [72, -13, 100], [79, -19, 119], 1);
  }
  private arc(a: number, r: number): Vertex {
    return [-58 + Math.cos(a) * r, 9, 135 - Math.sin(a) * r];
  }
  private quadrant(): void {
    for (const x of [-76, 76]) {
      for (const y of [-44, 44]) { this.rod(wood, 6, [x, y, 4], [x, 0, 83]); }
      this.rod(brass, 6, [x, 0, 83], [x, 0, 135]);
      this.orb(brass, x, 0, 135, 9);
    }
    this.block(dark, 0, 0, 74, 164, 16, 12);
    this.block(wood, 0, 0, 131, 160, 10, 9);
    const pivot: Vertex = [-58, 9, 135];
    for (let i = 0; i < 24; i++) {
      const a = Math.PI * i / 48, b = Math.PI * (i + 1) / 48;
      for (const r of [94, 115]) { this.rod(brass, 3, this.arc(a, r), this.arc(b, r)); }
      this.rod(brass, 1.7, this.arc(a, 115), this.arc(a, i % 4 ? 105 : 94));
    }
    for (const i of [0, 1, 2, 3]) { this.rod(brass, 3, pivot, this.arc(i * Math.PI / 6, 115)); }
    for (const x of [-76, 76]) {
      this.block(brass, x, 0, 0, 18, 98, 7, 3);
      this.rod(wood, 5, [x, -22, 40], [x, 22, 40]);
    }
    this.rod(red, 4, [-58, 15, 135], [49, 15, 67]);
    this.orb(vellum, -58, 15, 135, 7);
  }
}
