import type { Colour } from './brush';
import { Workshop } from './workshop';

const oak: Colour = [146, 79, 36], walnut: Colour = [86, 42, 24], maple: Colour = [202, 140, 76];
const brass: Colour = [194, 130, 52], gold: Colour = [245, 192, 92], iron: Colour = [54, 62, 69];
const flax: Colour = [255, 232, 181], rope: Colour = [198, 161, 104], wool: Colour = [158, 51, 52];

export class Machinery extends Workshop {
  paint(kind: 'balance' | 'spinningwheel' | 'windlass'): void {
    const [w, d] = this.align();
    this.scale = Math.min(1, w / 200, d / 100);
    this[kind]();
    this.finish();
  }
  private balance(): void {
    this.bench(176, 68, 40);
    this.turn(brass, 0, -4, 40, 21, 46, 21, 51, 12, 54, 8, 62, 4, 123, 3, 126, 7, 131, 4);
    this.orb(gold, 0, -4, 134, 6);
    this.rod(iron, 4, [-57, -4, 114], [57, -4, 126]);
    this.rod(gold, 2, [-57, -4, 117], [57, -4, 129]);
    this.rod(brass, 3, [0, 3, 120], [3, 3, 92], 0.8);
    for (const side of [-1, 1]) {
      const x = side * 57, z = 120 + side * 6;
      this.orb(gold, x, -4, z, 5);
      for (const [u, v] of [[0, -23], [-21, 10], [21, 10]] as const) {
        this.rod(brass, 1.2, [x, -4, z], [x + u, v - 4, z - 39]);
      }
      this.turn(gold, x, -4, z - 48, 7, z - 44, 19, z - 39, 25, z - 37, 24, z - 42, 18, z - 46, 0);
    }
    for (const x of [-65, -50]) { this.turn(iron, x, -5, 69, 6, 78, 5, 78, 2, 82, 4, 83, 0); }
    this.orb(wool, 56, -4, 86, 13, 11, 9);
  }
  private spinningwheel(): void {
    this.block(oak, 0, 0, 24, 153, 27, 10, 2);
    for (const x of [-68, 65]) {
      for (const s of [-1, 1]) { this.rod(walnut, 5, [x, s * 28, 0], [x, s * 7, 28]); }
    }
    this.rod(oak, 5, [-39, -12, 34], [-39, -12, 91]);
    this.rod(iron, 4, [-39, -17, 85], [-39, 23, 85]);
    for (let i = 0; i < 32; i++) {
      const a = Math.PI * i / 16, b = a + Math.PI / 16;
      const x = -39 + 45 * Math.cos(a), z = 85 + 45 * Math.sin(a);
      this.rod(oak, 5, [x, 0, z], [-39 + 45 * Math.cos(b), 0, 85 + 45 * Math.sin(b)]);
      if (i % 4 === 0) { this.rod(maple, 2, [-39, 0, 85], [x, 0, z]); }
    }
    this.rod(gold, 9, [-39, -5, 85], [-39, 12, 85]);
    this.block(maple, -32, 22, 4, 26, 28, 4);
    this.rod(walnut, 2, [-39, 22, 85], [-30, 22, 7]);
    for (const x of [32, 68]) { this.turn(oak, x, 0, 34, 8, 44, 4, 78, 4, 83, 6, 86, 0); }
    this.rod(iron, 3, [21, 0, 76], [81, 0, 76]);
    this.rod(wool, 13, [39, 0, 76], [61, 0, 76]);
    this.rod(flax, 1, [-22, 0, 127], [32, 0, 79]);
    this.rod(flax, 1, [-15, 0, 47], [32, 0, 73]);
    this.rod(maple, 3, [70, -10, 27], [81, -10, 116]);
    this.orb(flax, 79, -10, 110, 12, 12, 22);
  }
  private windlass(): void {
    for (const x of [-57, 57]) {
      this.block(walnut, x, 0, 0, 22, 79, 12, 2);
      for (const y of [-32, 32]) { this.rod(oak, 8, [x, y, 9], [x, 0, 66]); }
      this.block(iron, x, 0, 57, 17, 20, 18, 3);
    }
    this.rod(iron, 6, [-74, 0, 66], [76, 0, 66]);
    this.rod(maple, 19, [-40, 0, 66], [40, 0, 66]);
    for (const x of [-46, 39]) {
      this.rod(walnut, 31, [x, 0, 66], [x + 7, 0, 66]);
      this.rod(brass, 32, [x + 2, 0, 66], [x + 5, 0, 66]);
    }
    for (let i = 0; i < 10; i++) {
      const x = -36 + i * 7;
      this.rod(rope, 24, [x, 0, 66], [x + 6, 0, 66]);
    }
    this.rod(rope, 3, [29, 22, 66], [29, 28, 20]);
    this.rod(iron, 3, [29, 28, 20], [29, 28, 8]);
    this.rod(iron, 3, [29, 28, 8], [20, 28, 8]);
    this.rod(iron, 3, [20, 28, 8], [18, 28, 17], 1);
    this.rod(iron, 4, [73, 0, 66], [73, -21, 96]);
    this.rod(maple, 6, [71, -21, 96], [90, -21, 96]);
  }
}
