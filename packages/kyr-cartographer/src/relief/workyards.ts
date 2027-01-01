import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';

const elm: Colour = [169, 99, 52], rim: Colour = [220, 157, 85], oak: Colour = [107, 58, 38];
const iron: Colour = [64, 69, 69], tin: Colour = [164, 177, 171], brass: Colour = [226, 168, 76];
const water: Colour = [75, 141, 157], linen: Colour = [239, 224, 181], hide: Colour = [131, 48, 29];

export class Workyards extends Solid {
  paint(kind: 'handpump' | 'washboard' | 'cobbler' | 'bellframe' | 'wheelbench' | 'toolrail'): void {
    this.align();
    this[kind]();
    this.finish();
  }
  private handpump(): void {
    const green: Colour = [34, 100, 89];
    this.block(tin, 0, 0, 0, 74, 98, 6, 5);
    this.block(iron, 0, 27, 6, 52, 40, 2);
    for (let i = -3; i <= 3; i++) { this.block(tin, i * 7, 27, 8, 3, 35, 2); }
    this.turn(green, 0, -13, 0, 30, 8, 30, 13, 22, 24, 19, 27, 13, 95, 13, 102, 19, 111, 19,
      120, 14, 123, 20, 128, 20, 130, 0);
    for (const z of [30, 87, 118]) { this.turn(brass, 0, -13, z, 16, z + 5, 16); }
    this.turn(brass, 0, -13, 125, 20, 129, 20, 131, 10, 131, 0);
    this.rod(brass, 5, [0, -13, 118], [24, -13, 138]);
    for (let i = 0; i < 9; i++) {
      const t = Math.PI * 2 * i / 9;
      this.rod(green, 2, [13 * Math.cos(t), 13 * Math.sin(t) - 13, 35],
        [13 * Math.cos(t), 13 * Math.sin(t) - 13, 87]);
    }
    this.rod(green, 8, [0, 1, 106], [0, 32, 100]);
    this.rod(brass, 8, [0, 32, 100], [0, 32, 88]);
    this.rod(iron, 4, [0, -13, 128], [0, -13, 145]);
    this.rod(iron, 5, [0, -13, 145], [32, -13, 135]);
    this.rod(iron, 4, [32, -13, 135], [41, -13, 82]);
    this.rod(elm, 5, [41, -13, 82], [41, -13, 61]);
    this.orb(brass, 22, -13, 138, 7);
    this.turn(elm, 0, 30, 10, 14, 41, 18, 41, 15, 19, 12);
    this.turn(iron, 0, 30, 33, 18, 37, 18);
    this.turn(water, 0, 30, 29, 15, 29, 0);
    this.rod([156, 211, 217], 1.6, [0, 32, 88], [1, 32, 30]);
    this.turn(linen, 1, 32, 30, 6, 30, 4);
  }
  private washboard(): void {
    this.turn(elm, -35, 0, 0, 39, 43, 47, 43, 42, 9, 36);
    for (const z of [6, 34]) { this.turn(iron, -35, 0, z, 40 + z / 5, z + 5, 41 + z / 5); }
    for (let j = 0; j < 16; j++) {
      const a = j * Math.PI / 8, x = Math.cos(a), y = Math.sin(a);
      this.rod(oak, 0.9, [-35 + 39 * x, 39 * y, 1], [-35 + 47 * x, 47 * y, 42]);
    }
    this.turn(rim, -35, 0, 41, 47, 44, 47, 44, 42);
    this.turn(water, -35, 0, 34, 40, 34, 0);
    for (const x of [-58, -12]) { this.rod(rim, 5, [x, 12, 31], [x, -31, 95]); }
    for (let i = 0; i < 12; i++) {
      this.block(i % 2 ? tin : linen, -35, 9 - i * 3.5, 35 + i * 5, 45, 5, 5);
    }
    for (const x of [28, 78]) { this.block(oak, x, 0, 0, 8, 57, 22); }
    this.block(elm, 53, 0, 22, 74, 63, 7);
    for (const [i, c] of [linen, water, linen].entries()) { this.block(c, 52 + i * 2, 0, 29 + i * 9, 59, 46, 10, 5); }
  }
  private bench(depth: number, h: number): void {
    for (const x of [-73, 73]) {
      for (const s of [-1, 1]) { this.block(oak, x, (depth / 2 - 11) * s, 0, 13, 13, h); }
      this.block(elm, x, 0, 14, 10, depth - 14, 8);
    }
    this.block(oak, 0, 0, 14, 150, 9, 9);
    for (const d of [-1, 1]) { this.block(oak, 0, (depth / 2 - 9) * d, h - 13, 147, 7, 13); }
    const n = depth > 100 ? 6 : 3;
    for (let j = 0; j < n; j++) {
      this.block(j % 2 ? [155, 88, 46] : elm, 0, ((j + 0.5) / n - 0.5) * depth, h, 181, depth / n - 0.8, 9, 1);
    }
  }
  private cobbler(): void {
    this.bench(76, 38);
    this.relief(hide, [[-85, -32, 0], [-32, -29, 0], [-19, 5, 0], [-40, 30, 0], [-80, 31, 0]], 51, 4);
    for (const y of [-15, 13]) {
      this.orb(oak, -51, y, 55, 22, 10, 4);
      this.orb(rim, -51, y, 61, 21, 9, 7);
      this.orb(rim, -62, y, 68, 10, 9, 9);
    }
    this.turn(iron, 14, -12, 47, 12, 50, 12, 54, 6, 72, 5);
    this.orb(iron, 10, -12, 73, 19, 7, 5);
    this.rod(rim, 3, [5, 27, 50], [55, 8, 50]);
    this.rod(iron, 5, [50, -3, 51], [59, 19, 51]);
    this.turn(linen, 65, -19, 47, 9, 64, 9, 64, 0);
    this.turn(hide, 65, -19, 51, 10, 60, 10);
  }
  private bellframe(): void {
    for (const x of [-79, 79]) {
      this.block(oak, x, 0, 0, 19, 86, 11);
      this.block(elm, x, 0, 11, 14, 14, 145);
      for (const s of [-1, 1]) { this.rod(oak, 6, [x, 38 * s, 9], [x, 0, 90]); }
      this.block(iron, x, 0, 130, 19, 19, 19);
    }
    for (const x of [-79, 79]) {
      this.block(oak, x, 0, 152, 23, 22, 9, 2);
      this.orb(brass, x, 0, 163, 7);
      for (const z of [20, 97, 112]) { this.block(iron, x, 0, z, 18, 18, 5); }
    }
    this.rod(iron, 7, [-93, 0, 140], [93, 0, 140]);
    this.block(oak, 0, 0, 127, 110, 23, 25, 4);
    for (const x of [-39, 39]) {
      this.block(iron, x, 0, 126, 9, 26, 28);
      this.orb(brass, x, 14, 140, 3);
    }
    this.rod(iron, 4, [0, 0, 33], [0, 0, 130]);
    this.orb(iron, 0, 0, 29, 10);
    this.turn([166, 104, 43], 0, 0, 42, 42, 47, 45, 53, 44, 60, 36, 76, 30, 103, 26, 115, 20,
      120, 11, 132, 10, 132, 0, 113, 0, 107, 19, 72, 24, 46, 37, 42, 42);
    for (const [z, r] of [[48, 46], [68, 34], [103, 27]] as const) { this.turn(brass, 0, 0, z, r, z + 4, r); }
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      this.orb(brass, 28 * Math.cos(a), 28 * Math.sin(a), 90, 3, 3, 6);
    }
    this.rod(rim, 3, [50, 0, 133], [56, 8, 27]);
    this.orb(rim, 56, 8, 25, 5);
  }
  private spoke(i: number, r: number): Vertex {
    return [r * Math.cos(i * Math.PI / 6), r * Math.sin(i * Math.PI / 6), 62];
  }
  private wheelbench(): void {
    this.bench(152, 44);
    for (let i = 0; i < 12; i++) {
      this.rod(rim, 4, this.spoke(i, 9), this.spoke(i, 73));
      this.rod(oak, 8, this.spoke(i, 74), this.spoke(i + 1, 74));
      const [x, y] = this.spoke(i, 74);
      this.orb(tin, x, y, 70, 2.2);
      if (i !== 2) { this.rod(iron, 5, this.spoke(i, 81), this.spoke(i + 1, 81)); }
    }
    this.turn(rim, 0, 0, 53, 17, 81, 16, 81, 8, 53, 8);
    this.turn(iron, 0, 0, 69, 17, 76, 17);
  }
  private toolrail(): void {
    for (const x of [-81, 81]) {
      this.block(oak, x, 0, 0, 17, 70, 9);
      this.block(elm, x, 0, 9, 12, 12, 134);
      this.rod(oak, 4, [x, -32, 7], [x, 0, 57]);
    }
    for (const z of [22, 116]) { this.block(oak, 0, 0, z, 175, 13, 13); }
    for (const x of [-56, -19, 19, 56]) {
      this.rod(brass, 4, [x, 0, 121], [x, 22, 121]);
      if (x < 0) {
        this.rod(elm, 5, [x, 14, x === -56 ? 35 : 57], [x, 14, 130]);
        this.block(iron, x, 14, 125, 33, 15, 19, 3);
      } else {
        for (const s of [-1, 1]) {
          this.rod(iron, 3, [x - 11 * s, 15, 31], [x + 10 * s, 15, 118]);
          this.rod(iron, 3, [x + 10 * s, 15, 118], [x, 15, 130]);
        }
        this.orb(brass, x, 19, 76, 5);
      }
    }
  }
}
