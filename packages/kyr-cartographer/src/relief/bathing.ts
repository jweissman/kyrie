import type { Colour } from './brush';
import { Solid } from './solid';

const copper: Colour = [186, 99, 50], bright: Colour = [244, 170, 96], bronze: Colour = [96, 60, 43];
const stone: Colour = [177, 170, 152], rim: Colour = [236, 222, 187], iron: Colour = [64, 70, 71];
const oak: Colour = [145, 84, 42], flax: Colour = [255, 236, 186], teal: Colour = [38, 112, 112];
const water: Colour = [50, 130, 145], sky: Colour = [140, 211, 206];

export class Bathing extends Solid {
  paint(kind: 'cedartub' | 'laver' | 'ewer'): void {
    const [w, d] = this.align();
    this.scale = Math.min(1, w / 200, d / 200);
    this[kind]();
    this.finish();
  }
  private pool(x: number, y: number, z: number, r: number): void {
    this.turn(teal, x, y, z, r, z, 0);
    this.turn(water, x + 0.03 * r, y + 0.06 * r, z + 0.3, 0.89 * r, z + 0.3, 0);
    for (let i = 0; i < 8; i++) {
      const a = 0.5 + i / 6, b = a + 1 / 6;
      this.rod(sky, 0.85, [x + r * 0.7 * Math.cos(a), y + r * 0.7 * Math.sin(a), z + 0.8],
        [x + r * 0.7 * Math.cos(b), y + r * 0.7 * Math.sin(b), z + 0.8]);
    }
    for (const [a, b, length] of [[-0.52, -0.33, 0.39], [-0.23, -0.21, 0.34], [0.25, 0.38, 0.29]] as const) {
      this.rod(sky, 1.2, [x + a * r, y + b * r, z + 0.5], [x + (a + length) * r, y + b * r, z + 0.5]);
    }
  }
  private cedartub(): void {
    this.turn(oak, 0, 0, 0, 69, 62, 81, 62, 73, 8, 62);
    for (let i = 0; i < 24; i++) {
      const a = Math.PI * i / 12, x = Math.cos(a), y = Math.sin(a);
      this.rod(bronze, 1.3, [69 * x, 69 * y, 0], [81 * x, 81 * y, 62]);
    }
    for (const z of [10, 45]) { this.turn(iron, 0, 0, z, 71 + z / 5, z + 7, 72 + z / 5); }
    this.pool(0, 0, 52, 73);
    this.block(oak, -48, 0, 62, 31, 154, 6, 2);
    this.block(flax, -48, 39, 68, 28, 66, 4);
    this.block(flax, -48, 72, 23, 28, 4, 48);
    for (const z of [28, 35]) { this.block(teal, -48, 75, z, 28, 2, 3); }
    this.turn(copper, -48, -30, 68, 11, 85, 14, 85, 11, 70, 9);
    this.rod(oak, 3, [-39, -30, 80], [-12, -30, 83]);
  }
  private laver(): void {
    this.block(stone, 0, 0, 0, 127, 127, 12, 6);
    this.turn(stone, 0, 0, 12, 52, 19, 52, 24, 36, 28, 31, 58, 24, 69, 48, 76, 65, 88, 73);
    this.turn(rim, 0, 0, 23, 37, 28, 37, 28, 30);
    this.turn(rim, 0, 0, 86, 72, 92, 76, 96, 73, 96, 62, 92, 60, 78, 49);
    this.pool(0, 0, 88, 59);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      this.orb(teal, 68 * Math.cos(a), 68 * Math.sin(a), 96, 4, 4, 1.4);
    }
  }
  private ewer(): void {
    for (const x of [-71, 71]) {
      for (const y of [-38, 38]) {
        this.rod(bronze, 5, [x, y, 0], [x * 0.9, y * 0.9, 62]);
        this.orb(bright, x, y, 6, 6);
      }
      this.rod(copper, 3, [x, -38, 15], [x, 38, 15]);
    }
    this.block(bronze, 0, 0, 53, 167, 101, 10, 3);
    this.turn(copper, 28, 0, 63, 22, 67, 31, 82, 44, 86, 41, 84, 36, 69, 24);
    this.turn(bright, 28, 0, 82, 44, 86, 44, 86, 37);
    this.pool(28, 0, 80, 34);
    this.turn(teal, -43, -11, 63, 16, 66, 17, 72, 13, 84, 23, 95, 23, 106, 10, 122, 9, 129, 14, 129, 11, 121, 7);
    this.turn(bright, -43, -11, 88, 24, 93, 24);
    this.rod(bright, 3, [-52, -11, 115], [-74, -11, 111]);
    this.rod(bright, 3, [-74, -11, 111], [-64, -11, 89]);
    this.rod(teal, 8, [-26, -11, 97], [-8, -11, 122], 4);
    for (const y of [25, 39]) { this.rod(flax, 7, [-64, y, 70], [-19, y, 70]); }
  }
}
