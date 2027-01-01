import type { Colour } from './brush';
import { Solid } from './solid';

const oak: Colour = [148, 84, 40], tar: Colour = [49, 47, 42], straw: Colour = [228, 185, 111];
const clay: Colour = [174, 75, 44], iron: Colour = [77, 87, 95], water: Colour = [47, 129, 144];

export class Quayside extends Solid {
  paint(kind: 'mooringpost' | 'waterbutt' | 'capstan' | 'rainbarrel'): void {
    this.align();
    this[kind]();
    this.finish();
  }
  private mooringpost(): void {
    this.turn(tar, -14, 0, 0, 24, 10, 24, 12, 19, 67, 19, 68, 23, 76, 23, 76, 0);
    this.turn(oak, -14, 0, 77, 18, 77, 0);
    this.block(iron, -14, 0, 76, 5, 34, 3);
    for (let z = 31; z <= 52; z += 7) { this.turn(straw, -14, 0, z, 19, z + 3, 25, z + 7, 20); }
    this.rod(straw, 3, [7, -7, 33], [21, -13, 7]);
    this.turn(oak, 24, 0, 1, 19, 7, 19, 7, 8, 1, 8);
    for (const r of [12, 19]) { this.turn(straw, 24, 0, 5, r, 8, r + 2, 10, r, 9, r - 4, 5, r - 5); }
    this.rod(straw, 3, [37, 11, 9], [20, 32, 4]);
  }
  // The upper trough feeds the barrel. A short spout spills into the channel in the paving.
  private rainbarrel(): void {
    this.waterbutt();
    const copper: Colour = [89, 135, 120], rim: Colour = [157, 183, 150];
    this.rod(copper, 7, [0, -41, 179], [0, -41, 113]);
    this.rod(copper, 7, [0, -41, 113], [0, -16, 101]);
    for (const z of [113, 154]) { this.turn(iron, 0, -41, z, 8, z + 5, 8); }
    this.block(copper, 0, -37, 169, 96, 22, 9);
    this.block(tar, 0, -37, 178, 94, 17, 2);
    for (const y of [-47, -27]) { this.block(rim, 0, y, 176, 97, 4, 6); }
    this.rod(copper, 4, [0, 30, 34], [0, 46, 30]);
    this.rod(water, 2, [0, 46, 30], [0, 49, 5]);
  }
  private waterbutt(): void {
    this.turn(oak, 0, 0, 0, 32, 38, 40, 81, 34, 81, 30, 50, 32, 50, 0);
    for (const z of [8, 64]) { this.turn(iron, 0, 0, z, 38, z + 7, 38, z + 7, 34); }
    this.turn(straw, 0, 0, 80, 35, 83, 35, 83, 30);
    this.turn(water, 0, 0, 70, 31, 70, 0);
    this.rod([132, 208, 212], 1.5, [-20, -7, 71], [-7, -18, 71]);
    this.block(oak, 0, 18, 83, 72, 13, 5, 1);
    this.turn(clay, 17, 16, 88, 7, 100, 12, 100, 9, 90, 6, 90, 0);
    this.rod(straw, 3, [8, 16, 99], [-36, 16, 89]);
  }
  private capstan(): void {
    this.turn(tar, 0, 0, 0, 50, 9, 47, 12, 31, 74, 25, 74, 0);
    this.turn(oak, 0, 0, 10, 37, 18, 34, 58, 27, 62, 38, 77, 38, 77, 0);
    for (let z = 24; z <= 45; z += 7) { this.turn(straw, 0, 0, z, 33, z + 3, 37, z + 7, 32); }
    for (let i = 0; i < 6; i++) {
      const x = Math.cos(Math.PI * i / 3), y = Math.sin(Math.PI * i / 3);
      this.rod(oak, 6, [34 * x, 34 * y, 69], [88 * x, 88 * y, 69], 4);
      this.orb(iron, x * 84, y * 84, 69, 6);
      this.orb(straw, x * 29, y * 29, 77, 3);
    }
    this.turn(iron, 0, 0, 77, 18, 83, 15, 83, 0);
    this.rod(straw, 3, [23, 22, 27], [82, 48, 8]);
  }
}
