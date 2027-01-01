import type { Colour } from './brush';
import { Solid } from './solid';

const walnut: Colour = [87, 45, 32], oak: Colour = [159, 88, 46], pear: Colour = [215, 149, 84];
const brass: Colour = [213, 145, 48], gold: Colour = [253, 211, 115], ivory: Colour = [243, 222, 173];
const lake: Colour = [34, 77, 104], green: Colour = [37, 121, 106], red: Colour = [157, 38, 50];
const plum: Colour = [78, 29, 54], stripe: Colour = [211, 104, 60];

type Piece = 'dropcounter' | 'counter' | 'pilgrimcot' | 'reliquary' | 'foldingscreen' | 'audiencechair';

export class Household extends Solid {
  paint(kind: Piece): void {
    const [w, d] = this.align();
    const wide = kind === 'dropcounter' || kind === 'foldingscreen' ? 300 : kind === 'audiencechair' ? 100 : 200;
    this.scale = Math.min(1, w / wide, d / 100);
    this[kind]();
    this.finish();
  }
  private frame(top: number, across: number, deep: number): void {
    for (const x of [-across, across]) {
      for (const y of [-deep, deep]) { this.block(oak, x, y, 0, 8, 8, top); }
      this.block(walnut, x, 0, top - 10, 7, deep * 2, 8);
    }
    for (const y of [-deep, deep]) { this.block(walnut, 0, y, top - 10, across * 2, 6, 9); }
  }
  // The open leaf bears on two swinging brackets. The hinge pins run along the wall.
  private dropcounter(): void {
    for (const x of [-123, 123]) {
      this.block(walnut, x, -42, 0, 16, 14, 126);
      this.block(oak, x, -2, 58, 10, 78, 7);
      this.rod(oak, 5, [x, -38, 9], [x, 31, 59]);
      for (const z of [12, 49]) { this.turn(brass, x, -33, z, 7, z + 8, 7); }
    }
    this.block(walnut, 0, -43, 108, 288, 12, 13);
    for (const y of [-26, 0, 26]) { this.block(pear, 0, y, 65, 288, 25, 6, 1); }
    for (const x of [-105, 105]) {
      this.rod(brass, 4, [x - 15, -39, 70], [x + 15, -39, 70]);
      this.block(walnut, x, -24, 71, 10, 31, 2);
      this.orb(gold, x, -14, 73, 2);
    }
    for (const [i, colour] of [lake, red, green].entries()) {
      const x = -66 + i * 42;
      this.block(colour, x, 0, 71, 38, 78, 7, 2);
      this.block(colour, x, 40, 36 + i * 6, 38, 4, 40 - i * 6);
      this.block(ivory, x, 42, 42 + i * 6, 37, 2, 4);
    }
    for (const y of [-16, 10]) { this.rod(stripe, 12, [55, y, 83], [121, y, 83]); }
  }
  // The counting board sits at the merchant's right. A ledger and small stacks of coins face the buyer.
  private counter(): void {
    this.frame(56, 84, 30);
    this.block(walnut, 0, 0, 11, 171, 58, 5);
    for (let x = -72; x <= 72; x += 36) {
      this.block(oak, x, 31, 14, 33, 4, 34, 2);
      this.block(pear, x, 34, 19, 25, 2, 23);
    }
    this.block(walnut, 0, 0, 55, 186, 78, 6);
    this.block(pear, 0, 0, 61, 188, 80, 4, 2);
    this.block(green, -43, 0, 65, 75, 59, 2);
    for (const x of [-59, -27]) {
      this.block(ivory, x, 0, 67, 31, 50, 4, 2);
      for (let y = -16; y < 21; y += 7) { this.block(oak, x, y, 71, 19, 1.6, 1); }
    }
    this.block(walnut, 46, -9, 65, 71, 44, 4);
    for (let i = 0; i < 4; i++) {
      const y = 6 - i * 10;
      this.rod(brass, 1.2, [14, y, 72], [78, y, 72]);
      for (let j = 0; j < 6; j++) { this.orb(i % 2 ? ivory : stripe, 20 + j * 7 + (i < j ? 16 : 0), y, 72, 3, 4, 4); }
    }
    for (const x of [13, 79]) { this.block(oak, x, -9, 66, 5, 44, 10); }
    for (const x of [26, 40, 54]) { this.turn(gold, x, 25, 65, 6, 65 + x / 5, 6, 65 + x / 5, 0); }
  }
  private pilgrimcot(): void {
    this.frame(23, 86, 32);
    this.block(pear, 0, 0, 22, 175, 70, 6);
    this.block(ivory, 0, 0, 28, 171, 68, 11, 5);
    this.orb(ivory, -66, 0, 40, 16, 28, 9);
    this.block(lake, 19, 0, 37, 125, 73, 6, 3);
    for (const x of [-35, -30, 61, 66]) { this.block(gold, x, 0, 43, 2, 70, 1); }
    this.rod(oak, 10, [77, -29, 50], [77, 29, 50]);
    for (const y of [-19, 19]) { this.rod(walnut, 11, [77, y, 50], [77, y + 5, 50]); }
    this.rod(pear, 2.5, [-84, 40, 35], [81, 40, 30]);
    this.orb(brass, -85, 40, 35, 5);
  }
  private reliquary(): void {
    this.frame(46, 76, 28);
    this.block(walnut, 0, 0, 45, 179, 78, 8, 3);
    this.block(red, 0, 0, 53, 106, 78, 2);
    this.block(red, 0, 38, 17, 106, 2, 38);
    this.block(gold, 0, 39, 22, 106, 2, 3);
    this.block(brass, 0, 0, 55, 91, 53, 6);
    this.block(lake, 0, 0, 61, 83, 46, 35);
    for (const x of [-36, -18, 0, 18, 36]) {
      this.block(gold, x, 0, 61, 4, 49, 35);
      this.orb(x ? ivory : red, x, 25, 78, 5, 3, 7);
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) { this.block(i % 3 ? green : brass, 0, s * (26 - i * 4), 94 + i * 4, 94, 6, 6); }
      this.turn(brass, s * 67, 0, 53, 11, 58, 5, 73, 4, 79, 11, 82, 11, 82, 0);
      this.turn(ivory, s * 67, 0, 82, 6, 102, 6, 102, 0);
    }
    this.rod(gold, 4, [-49, 0, 123], [49, 0, 123]);
    for (const x of [-42, 0, 42]) { this.orb(gold, x, 0, 128, 5); }
  }
  private foldingscreen(): void {
    for (let i = 0; i <= 4; i++) {
      const x = i * 68 - 136, y = i % 2 ? -20 : 20;
      this.block(walnut, x, y, 0, 10, 24, 6, 2);
      this.block(oak, x, y, 4, 7, 7, 142);
      this.orb(gold, x, y, 147, 5);
      if (i < 4) { this.leaf(x, y, i); }
    }
  }
  private leaf(x: number, y: number, i: number): void {
    const angle = this.angle, a = (x + 34) * this.scale / 100;
    this.centre = [this.it.cx + a * Math.cos(angle), this.it.cy + a * Math.sin(angle)];
    this.angle += Math.atan2(-y, 34);
    const field = i === 1 || i === 2 ? red : lake;
    this.block(field, 0, 0, 15, 76, 4, 119);
    for (const z of [14, 134]) { this.block(walnut, 0, 0, z, 80, 8, 6); }
    for (const z of [24, 32, 126]) { this.block(brass, 0, 0, z, 75, 6, 3); }
    for (const t of [-1, 1]) {
      this.block(brass, 33 * t, 0, 24, 2, 6, 102);
      for (const side of [-1, 1]) {
        this.rod(gold, 1.7, [0, 3 * side, 44], [t * 24, 3 * side, 80]);
        this.rod(gold, 1.7, [0, 3 * side, 116], [t * 24, 3 * side, 80]);
      }
    }
    this.orb(gold, 0, 0, 80, 14, 6, 14);
    this.orb(field === red ? plum : green, 0, 0, 80, 8, 7, 8);
    this.angle = angle;
    this.centre = undefined;
  }
  private audiencechair(): void {
    for (const s of [-1, 1]) {
      const x = s * 32;
      for (const y of [-23, 23]) { this.rod(walnut, 4, [x, y, 2], [-x, y, 42]); }
      this.rod(oak, 4, [x, -27, 39], [x, 27, 39]);
      this.block(oak, x, -26, 37, 6, 7, 63);
      this.orb(gold, x, -26, 101, 5);
      this.turn(brass, x, 22, 39, 5, 61, 3, 61, 0);
      this.block(pear, x, 0, 59, 8, 57, 6, 2);
    }
    this.orb(gold, 0, 27, 22, 6);
    this.block(walnut, 0, 0, 37, 69, 55, 5);
    this.block(red, 0, 0, 42, 57, 52, 10, 4);
    this.block(plum, 0, -25, 47, 60, 6, 46);
    this.block(brass, 0, -26, 92, 65, 8, 5);
    for (let i = -3; i <= 3; i++) { this.rod(gold, 2, [0, -21, 53], [i * 8, -21, 87 - i * i]); }
  }
}
