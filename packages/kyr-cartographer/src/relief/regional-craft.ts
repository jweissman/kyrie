import type { Colour } from './brush';
import { Solid } from './solid';

export const wood: Colour = [145, 84, 40], oak: Colour = [86, 44, 25], honey: Colour = [201, 132, 61];
export const green: Colour = [25, 109, 84], jade: Colour = [64, 163, 125], blue: Colour = [29, 98, 147];
export const brass: Colour = [192, 121, 43], gold: Colour = [245, 192, 82], russet: Colour = [165, 53, 38];
export const bone: Colour = [250, 219, 163], wool: Colour = [114, 32, 35], purple: Colour = [106, 43, 70];
export const ash: Colour = [128, 107, 80], hemp: Colour = [211, 163, 92], sail: Colour = [226, 207, 166];
export const pine: Colour = [101, 109, 90], ink: Colour = [39, 59, 65];

// The same joints and cuts in the small of a chair and on a public building.
export class Craft extends Solid {
  protected diamond(c: Colour, ...[x, y, z, r]: [number, number, number, number]): void {
    this.carve(c, [[x, z + r, 0], [x + r, z, 0], [x, z - r, 0], [x - r, z, 0]], y, true);
  }
  protected lattice(...[x, y, z, r, n]: [number, number, number, number, number]): void {
    for (let row = 0; row < n; row++) {
      for (const col of [-1, 1]) {
        const mid = x + col * r, h = z + (2 * row + 1) * r;
        for (const sign of [-1, 1]) {
          this.rod(blue, r * 0.18, [mid, y, h + sign * r], [mid - r, y, h]);
          this.rod(blue, r * 0.18, [mid, y, h + sign * r], [mid + r, y, h]);
        }
        this.orb(gold, mid, y, h + r, r * 0.22);
      }
    }
  }
  protected leaf(...[x, y, z, r, s]: [number, number, number, number, number]): void {
    this.carve(green, [[x, z, 0], [x + s * r, z + r * 0.4, 0], [x + s * r * 1.2, z + r * 1.5, 0],
      [x + s * r * 0.18, z + r, 0]], y, true);
    this.rod(jade, r * 0.09, [x, y + 1, z], [x + s * r, y + 1, z + 1.2 * r]);
  }
  protected binding(x: number, y: number, z: number, r: number): void {
    for (const i of [-1, 0, 1]) {
      this.turn(hemp, x, y, z + (i - 0.43) * r / 2, r, z + i * r / 2, r * 1.08, z + (i + 0.43) * r / 2, r);
    }
    this.rod(hemp, r / 6, [x - r * 0.4, y + r, z - r], [x + r * 0.4, y + r, z + r]);
  }
}
