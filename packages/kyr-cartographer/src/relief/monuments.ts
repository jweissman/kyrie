import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { Solid } from './solid';
import { ThingBrush, type Placed } from './thing-brush';

const gold: Colour = [209, 160, 76], bronze: Colour = [152, 94, 44], dark: Colour = [73, 43, 30];
const pall: Colour = [52, 69, 81], red: Colour = [136, 38, 43], wax: Colour = [229, 209, 169];

export class Monuments extends Solid {
  private static readonly pieces = ['pillar', 'altar', 'tomb', 'bier', 'coffin', 'idol', 'obelisk', 'bell', 'urn',
    'jar'] as const;
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const piece = this.pieces.find(p => p === kind);
    if (!piece) { return false; }
    const f = new Monuments(it, by);
    f[piece]();
    f.finish();
    return true;
  }
  private stone(tone: number): Colour { return ThingBrush.of3(this.it.face, tone); }
  private pillar(): void {
    this.block(this.stone(0.93), 0, 0, 0, 75, 75, 14, 5);
    this.turn(this.stone(1.19), 0, 0, 14, 34, 19, 35, 24, 29, 27, 29, 30, 24);
    this.turn(this.stone(1.06), 0, 0, 30, 24, 85, 21, 86, 26, 90, 26, 97, 30);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      this.rod(this.stone(1.23), 4, [23 * Math.cos(a), 23 * Math.sin(a), 29],
        [20 * Math.cos(a), 20 * Math.sin(a), 86]);
    }
    this.turn(this.stone(1.24), 0, 0, 97, 31, 103, 31, 106, 28, 106, 0);
    this.turn(this.stone(1.05), 0, 0, 106, 22, 107, 22, 107, 0);
  }
  private altar(): void {
    const [w, d] = this.align(), { cx, cy } = this.it;
    this.block(this.stone(0.97), 0, 0, 0, w - 25, d - 29, 10, 4);
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 34);
      this.block(this.stone(1.17), x, 0, 10, 26, d - 43, 37, 4);
      this.turn(gold, x, -4, 55, 13, 60, 12, 62, 5);
      this.turn(wax, x, -4, 62, 6, 81, 6, 81, 0);
      this.surface.glows = true;
      this.orb([255, 200, 98], x, -4, 88, 5, 5, 9);
      this.surface.glows = false;
    }
    this.block(this.stone(1.3), 0, 0, 45, w - 15, d - 14, 12, 4);
    this.block(red, 0, 0, 57, 59, d - 14, 2);
    for (const s of [-1, 1]) {
      this.block(red, 0, s * (d / 2 - 8), 17, 59, 3, 42);
      this.block(gold, 0, s * (d / 2 - 8), 19, 59, 4, 4);
      this.block(gold, 24 * s, 0, 59, 3, d - 14, 1);
    }
    this.star(60, 15);
    this.by.light(cx, cy, 0.4, 3.2);
  }
  private star(z: number, r: number): void {
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * i / 4, l = i % 2 ? r * 0.66 : r;
      this.rod(gold, 4, [0, 0, z], [l * Math.cos(a), l * Math.sin(a), z], 0);
    }
  }
  private tomb(): void {
    const [, d] = this.align('deep');
    this.block(this.stone(0.96), 0, 0, 0, 83, d - 18, 11, 4);
    this.block(this.stone(1.1), 0, 0, 11, 67, d - 34, 29);
    this.block(this.stone(0.81), 0, 0, 39, 73, d - 30, 4);
    this.block(this.stone(1.32), 0, 0, 43, 83, d - 17, 17, 10);
    this.block(this.stone(0.85), 0, 0, 60, 49, d - 52, 2);
    this.block(this.stone(1.18), 0, 0, 62, 42, d - 59, 3);
    this.turn(this.stone(0.74), 0, -30, 65, 15, 67, 15, 67, 0);
    this.orb(gold, 0, -30, 67, 9, 9, 3);
    for (let i = 0; i < 4; i++) { this.block(this.stone(0.76), 0, 6 + 8 * i, 65, 30 - i * 3, 3, 1); }
  }
  private bier(): void {
    const [, d] = this.align('deep');
    for (const s of [-1, 1]) {
      const x = s * 34;
      this.rod(dark, 5, [x, 4 - d / 2, 29], [x, d / 2 - 4, 29]);
      for (const y of [33 - d / 2, d / 2 - 33]) {
        this.block(dark, x, y, 0, 10, 10, 28);
        this.turn(gold, x, y, 3, 6, 8, 6);
      }
    }
    for (let i = -3; i <= 3; i++) { this.block(bronze, 0, i * (d - 78) / 6, 30, 80, 15, 5); }
    this.block(pall, 0, 0, 35, 84, d - 68, 8, 4);
    for (const s of [-1, 1]) {
      this.block(pall, s * 40, 0, 11, 4, d - 68, 28);
      this.block(gold, 0, s * (d / 2 - 46), 43, 78, 5, 1);
    }
    this.star(44, 23);
  }
  private coffin(): void {
    const [, d] = this.align('deep'), h = d / 2 - 12;
    for (const [z, inset, c] of [[38, 0, dark], [41, 0, bronze], [47, 3, [85, 52, 47]],
      [49, 9, [51, 36, 39]]] as const) {
      const a = 43 - inset, b = 28 - inset, l = h - inset;
      this.relief(c, [[-b, -l, z], [b, -l, z], [a, -0.49 * l, z], [b, l, z], [-b, l, z], [-a, -0.49 * l, z]],
        z, z === 38 ? 36 : 6);
    }
    this.star(50, 17);
    this.block(gold, 0, 0, 49, 4, 1.25 * h, 1);
    for (const s of [-1, 1]) { for (const y of [-32, 24]) { this.orb(gold, s * 39, y, 28, 5, 11, 4); } }
  }
  private obelisk(): void {
    this.block(this.stone(0.87), 0, 0, 0, 85, 85, 16, 6);
    this.block(this.stone(1.13), 0, 0, 16, 64, 64, 14, 4);
    this.block(this.stone(0.84), 0, 0, 30, 46, 46, 110, 10);
    this.block(gold, 0, 0, 140, 27, 27, 14, 13.5);
    for (const z of [37, 118]) { this.block(bronze, 0, 0, z, 48, 48, 5); }
    for (let i = 0; i < 4; i++) { this.orb(gold, 0, 23, 55 + 16 * i, 4, 2, 6); }
  }
  private idol(): void {
    const { cx, cy } = this.it;
    this.scale = Math.min(1, this.it.box[2] / 2, this.it.box[3] / 2);
    this.block(this.stone(0.78), 0, 0, 0, 173, 159, 23, 9);
    this.block(this.stone(1.01), 0, 0, 23, 141, 129, 16, 5);
    this.turn(this.stone(0.84), 0, -6, 39, 59, 61, 58, 108, 43, 108, 0);
    this.orb(this.stone(1.1), 0, -5, 119, 54, 45, 51);
    for (const s of [-1, 1]) {
      this.rod(this.stone(1.13), 24, [s * 32, -6, 139], [s * 53, -16, 180], 2);
      this.orb(this.stone(0.68), s * 21, 34, 126, 21, 10, 22);
      this.surface.glows = true;
      this.orb([255, 199, 86], s * 21, 42, 129, 11, 6, 12);
      this.surface.glows = false;
      this.rod(this.stone(1.13), 10, [s * 63, 10, 85], [s * 37, 44, 48], 18);
      this.orb(gold, s * 21, 46, 42, 16, 15, 6);
    }
    this.rod(bronze, 12, [0, 43, 122], [0, 60, 100], 1);
    this.by.light(cx, cy + 0.5, 0.45, 4);
  }
  private bell(): void {
    this.scale = Math.min(this.it.box[2], this.it.box[3], 2);
    for (const x of [-41, 41]) {
      this.block(dark, x, 0, 0, 10, 61, 8, 3);
      this.block(dark, x, 0, 7, 8, 9, 81);
      for (const s of [-1, 1]) { this.rod(bronze, 3, [x, s * 26, 7], [x, 0, 46]); }
    }
    this.orb(dark, 0, 0, 9, 8);
    this.turn(bronze, 0, 0, 13, 35, 19, 35, 27, 27, 49, 21, 58, 20, 65, 13, 68, 6, 79, 6);
    this.turn(gold, 0, 0, 14, 36, 18, 36, 20, 34);
    this.turn(gold, 0, 0, 52, 22, 56, 22, 57, 20);
    this.rod(dark, 6, [-48, 0, 81], [48, 0, 81]);
    for (const x of [-6, 6]) { this.rod(gold, 3, [x, 0, 66], [x, 0, 87]); }
  }
  // A broad store jar as on the Salt Quay. The lip turns down inside the pot.
  private jar(): void {
    const clay: Colour = [176, 85, 51], slip: Colour = [218, 132, 78];
    this.turn(clay, 0, 0, 0, 19, 4, 21, 14, 27, 27, 33, 38, 34, 49, 31, 57, 24, 60, 22);
    this.turn(slip, 0, 0, 59, 22, 63, 26, 66, 25, 66, 21, 63, 19, 59, 19);
    this.turn(clay, 0, 0, 59, 19, 48, 19);
    this.turn(dark, 0, 0, 48, 19, 48, 0);
    for (const z of [39, 45]) { this.turn(wax, 0, 0, z, 35 - (z - 39) / 4, z + 2, 34 - (z - 39) / 4); }
    for (const s of [-1, 1]) {
      this.rod(clay, 2.8, [s * 26, 0, 53], [s * 37, 0, 50]);
      this.rod(clay, 2.8, [s * 37, 0, 50], [s * 37, 0, 40]);
      this.rod(clay, 2.8, [s * 37, 0, 40], [s * 32, 0, 35]);
    }
  }
  private urn(): void {
    const clay: Colour = [167, 83, 47];
    this.turn(clay, 0, 0, 0, 16, 5, 17, 9, 12, 30, 25, 41, 26, 48, 22, 55, 13, 62, 14, 66, 18, 66, 12, 57, 11);
    this.turn(dark, 0, 0, 57, 12, 57, 0);
    this.turn(wax, 0, 0, 63, 16, 66, 18.5, 67, 18, 67, 12, 64, 12);
    this.turn(pall, 0, 0, 29, 25, 40, 27, 43, 26);
    this.turn(gold, 0, 0, 41, 27, 44, 26);
    this.turn(gold, 0, 0, 26, 23, 29, 25);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      this.orb(wax, 26 * Math.cos(a), 26 * Math.sin(a), 35, 3);
    }
    for (const s of [-1, 1]) {
      this.rod(clay, 3.5, [s * 13, 0, 59], [s * 31, 0, 62]);
      this.rod(clay, 3.5, [s * 31, 0, 62], [s * 36, 0, 56]);
      this.rod(clay, 3.5, [s * 36, 0, 56], [s * 33, 0, 43]);
      this.rod(clay, 3.5, [s * 33, 0, 43], [s * 25, 0, 37]);
    }
  }
}
