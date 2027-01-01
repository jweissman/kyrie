import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';

const oak: Colour = [137, 84, 50], dark: Colour = [84, 52, 35], wood: Colour = [172, 119, 73];
const iron: Colour = [65, 66, 69], steel: Colour = [141, 147, 147], brass: Colour = [174, 122, 58];
const gold: Colour = [225, 178, 84], stone: Colour = [148, 140, 124], sand: Colour = [192, 181, 152];
const paper: Colour = [230, 212, 174], rope: Colour = [182, 143, 99], blue: Colour = [50, 98, 122];

// Woodwork and machinery. The bed of a press and the table of a scribe stand at the same height.
export class Workshop extends Solid {
  protected bench(w: number, d: number, z = 48): void {
    for (const x of [8 - w / 2, w / 2 - 8]) {
      for (const y of [8 - d / 2, d / 2 - 8]) { this.block(dark, x, y, 0, 9, 9, z); }
      this.block(oak, x, 0, 11, 7, d - 10, 7);
    }
    this.block(dark, 0, 0, z - 8, w - 3, d - 3, 5);
    for (let i = -1; i <= 1; i++) { this.block(oak, 0, i * d / 3, z - 4, w, d / 3 - 1, 4); }
  }
  telescope(): void {
    this.scale = Math.min(1, this.it.box[2] / 2, this.it.box[3] / 2);
    for (const [x, y] of [[-58, -21], [60, -19], [-4, 66]] as const) {
      this.rod(oak, 6, [x, y, 3], [0, 0, 86]);
      this.rod(brass, 7, [x, y, 3], [x * 0.86, y * 0.86, 15]);
    }
    this.orb(brass, 0, 0, 88, 15);
    for (const [a, b, r, c] of [[-83, -49, 8, iron], [-70, 2, 11, brass], [-40, 70, 16, [52, 77, 86]],
      [-41, -34, 18, gold], [-8, 4, 19, brass], [58, 72, 20, gold], [72, 74, 16, blue]] as const) {
      this.rod(c, r, this.axis(a), this.axis(b));
    }
    this.orb([154, 202, 207], 72, 28, 149, 4);
  }
  private axis(x: number): Vertex { return [x, x * 0.32, 105 + x * 0.55]; }
  printingpress(): void {
    this.angle = -0.14;
    this.bench(109, 166);
    for (const x of [-60, 60]) {
      this.block(dark, x, -12, 0, 19, 142, 10);
      this.block(oak, x, -12, 10, 16, 20, 114);
      this.rod(wood, 6, [x, -71, 9], [x, -12, 68]);
      this.rod(wood, 6, [x, 46, 9], [x, -12, 68]);
      this.block(iron, x, -12, 102, 18, 22, 7);
    }
    this.block(iron, 0, 15, 48, 91, 125, 6);
    this.block(paper, 0, 34, 54, 72, 92, 2);
    for (let j = 0; j < 5; j++) { this.block(iron, 0, 37 + 7 * j, 56, j === 4 ? 28 : 53, 2.5, 1); }
    this.block(dark, 0, -12, 67, 92, 75, 7);
    this.block(wood, 0, -12, 74, 79, 62, 6);
    this.rod(iron, 10, [0, -12, 80], [0, -12, 144]);
    for (let z = 84; z <= 144; z += 8) { this.turn(steel, 0, -12, z, 10, z + 2, 12, z + 4, 10); }
    this.block(oak, 0, -12, 109, 148, 28, 16);
    this.rod(wood, 4, [-27, -19, 95], [80, 22, 95]); this.orb(dark, 80, 22, 95, 7);
    this.turn(brass, 0, -12, 138, 13, 146, 13, 146, 0);
  }
  orrery(): void {
    this.turn(dark, 0, 0, 0, 76, 7, 81, 13, 81, 18, 74, 18, 0);
    this.turn(brass, 0, 0, 12, 82, 17, 82, 20, 78, 20, 0);
    this.turn([39, 55, 65], 0, 0, 21, 75, 21, 0);
    for (let j = 0; j < 32; j++) {
      const t = j * Math.PI / 16, x = Math.cos(t), y = Math.sin(t), a = j % 4 ? 71 : 66;
      this.rod(gold, 1, [a * x, a * y, 21], [76 * x, 76 * y, 21]);
    }
    this.turn(brass, 0, 0, 21, 17, 31, 17, 35, 8, 81, 6);
    for (const [r, z, a, size, c] of [[67, 42, 0.41, 11, [170, 62, 39]], [51, 54, 2.24, 13, blue],
      [36, 67, 3.46, 8, sand]] as const) {
      const x = r * Math.cos(a), y = r * Math.sin(a);
      this.turn(brass, 0, 0, z - 2, r, z, r, z, r - 3, z - 2, r - 3);
      this.rod(gold, 2.5, [0, 0, z], [x, y, z]);
      this.rod(brass, 2, [x, y, z], [x, y, z + 15]);
      this.orb(c, x, y, z + 16, size);
    }
    this.orb(gold, 0, 0, 82, 17);
    this.by.light(this.it.cx, this.it.cy, 0.28, 2.4);
  }
  millstone(): void {
    this.turn([111, 108, 98], 0, 0, 0, 85, 14, 85, 17, 80, 17, 0);
    this.turn(stone, 0, 0, 19, 78, 23, 82, 38, 82, 42, 78, 42, 17, 18, 17);
    this.turn(sand, 0, 0, 39, 82, 43, 78, 43, 74);
    for (let j = 0; j < 8; j++) {
      this.angle = j * Math.PI / 4;
      for (let i = 0; i < 3; i++) {
        const y = 11 + i * 11;
        this.rod([106, 101, 91], i ? 1.2 : 2, [15 + i * 12, y, 43], [74 - i * 4, y, 43]);
      }
    }
    this.rod(iron, 8, [0, 0, 13], [0, 0, 53]); this.block(iron, 0, 0, 43, 54, 8, 5);
    this.angle = 0;
  }
  breadoven(): void {
    this.coldoven();
    for (const x of [-14, 0, 14]) { this.orb([220, 94, 37], x, 71, 54, 7, 3, x ? 6 : 11); }
    this.by.light(this.it.cx, this.it.cy + 0.65, 0.37, 2.4);
  }
  // With nothing burning in it.
  coldoven(): void {
    this.angle = -0.22;
    this.block([112, 94, 78], 0, 0, 0, 151, 138, 38);
    this.block(stone, 0, 4, 38, 158, 155, 10);
    this.turn([171, 92, 55], 0, -9, 48, 73, 70, 73, 87, 67, 99, 55, 111, 38, 117, 17, 117, 0);
    for (const [z, r] of [[68, 73], [86, 67], [99, 55], [110, 39]] as const) {
      this.turn([134, 76, 49], 0, -9, z, r + 1, z + 2, r + 1);
    }
    this.block([128, 74, 51], 26, -40, 83, 29, 29, 54);
    this.block(stone, 26, -40, 137, 35, 35, 6); this.block(dark, 26, -40, 143, 23, 23, 1);
    this.block([48, 31, 29], 0, 62, 48, 56, 16, 18);
    this.rod([48, 31, 29], 27, [0, 47, 65], [0, 70, 65]);
    for (let j = 0; j <= 10; j++) {
      const t = j * Math.PI / 10;
      this.rod(j % 2 ? stone : sand, 6, [32 * Math.cos(t), 44, 65 + 32 * Math.sin(t)],
        [32 * Math.cos(t), 73, 65 + 32 * Math.sin(t)]);
    }
    for (const x of [-32, 32]) { this.block(stone, x, 61, 48, 10, 25, 17); }
  }
  skep(): void {
    this.block(dark, 0, 0, 0, 71, 71, 9);
    for (let j = 0; j < 8; j++) {
      const z = 9 + j * 8, r = 32 - j * j * 0.38;
      this.turn(j % 2 ? [181, 126, 55] : [196, 143, 68], 0, 0, z, r - 2, z + 4, r, z + 8, r - 2, z + 8, 0);
    }
    this.orb(rope, 0, 0, 72, 11, 11, 4);
    this.rod([46, 32, 21], 8, [0, 27, 19], [0, 34, 19]); this.block(wood, 0, 32, 10, 25, 12, 3);
  }
  sacks(): void {
    for (const [x, y, h, c] of [[-19, -12, 53, [186, 151, 103]], [17, 12, 41, [208, 180, 126]]] as const) {
      this.turn(c, x, y, 0, 15, 6, 21, h * 0.55, 22, h * 0.8, 16, h, 6, h + 9, 12, h + 10, 7, h + 6, 0);
      this.turn(dark, x, y, h - 2, 8, h + 2, 8, h + 2, 5);
      for (const s of [-1, 1]) { this.rod(rope, 1.4, [x, y + 7, h], [x + s * 8, y + 17, h - 12]); }
    }
  }
}
