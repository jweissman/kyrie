import type { Colour } from './brush';
import { Solid } from './solid';

const dark: Colour = [53, 54, 50], reed: Colour = [207, 150, 77], willow: Colour = [141, 81, 43];
const ice: Colour = [184, 220, 222], silver: Colour = [228, 231, 206], trout: Colour = [81, 137, 144];
const salmon: Colour = [204, 111, 79], fin: Colour = [40, 86, 105];

export class Fishery extends Solid {
  // The tail is forked. A dorsal stripe and a black eye read on even the small fish.
  private fish([x, y, z]: [number, number, number], colour: Colour, s: number): void {
    const tail = x - 25 * s;
    this.carve(fin, [[tail, y, 0], [tail - 9 * s, y - 9, 0], [x - 9 * s, y, 0], [tail - 9 * s, y + 9, 0]], z);
    this.orb(colour, x, y, z, 22, 8, 6);
    this.orb(silver, x, y + 2, z + 2, 20, 5, 5);
    this.orb(dark, x + s * 13, y + 1, z + 6, 2.2);
  }
  protected fishstall(): void {
    for (const x of [-80, 0, 80]) {
      this.block(willow, x, 45, 54, 78, 65, 7, 2);
      this.block(ice, x, 45, 61, 65, 55, 2);
      for (const side of [-1, 1]) {
        this.block(reed, x + side * 35, 45, 60, 5, 64, 9);
        this.block(reed, x, 45 + side * 30, 60, 65, 4, 9);
      }
      for (const i of [-1, 0, 1]) {
        this.fish([x + (i ? 6 : -6), 45 + i * 18, 69], x === 0 ? salmon : trout, i ? 1 : -1);
      }
    }
  }
  basket(): void {
    this.align();
    this.turn(willow, 0, 0, 0, 26, 39, 39, 39, 34, 12, 24, 12, 0);
    for (let z = 6; z < 38; z += 8) { this.turn(reed, 0, 0, z, 27 + z / 3, z + 3, 29 + z / 3); }
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI / 7, x = Math.cos(a), y = Math.sin(a);
      this.rod(willow, 2, [27 * x, 27 * y, 0], [39 * x, 39 * y, 40]);
    }
    this.turn(reed, 0, 0, 38, 40, 42, 39, 42, 34);
    this.turn(ice, 0, 0, 34, 33, 34, 0);
    this.fish([4, -14, 42], trout, 1);
    this.fish([-5, 0, 47], salmon, -1);
    this.fish([5, 15, 42], trout, 1);
    for (const s of [-1, 1]) {
      this.rod(reed, 3, [36 * s, -12, 40], [42 * s, 0, 55]);
      this.rod(reed, 3, [42 * s, 0, 55], [36 * s, 12, 40]);
    }
    this.finish();
  }
}
