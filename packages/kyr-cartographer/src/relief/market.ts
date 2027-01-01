import type { Colour } from './brush';
import { Fishery } from './fishery';

const oak: Colour = [147, 86, 44], pine: Colour = [204, 142, 77], dark: Colour = [81, 43, 29];
const brass: Colour = [245, 182, 73], cream: Colour = [248, 224, 163], shadow: Colour = [52, 37, 34];
const red: Colour = [182, 45, 38], green: Colour = [30, 116, 87], blue: Colour = [42, 87, 146];
const grape: Colour = [102, 54, 113], lime: Colour = [155, 184, 58], peach: Colour = [240, 112, 37];

export type Stall = 'fishstall' | 'fruitstall' | 'silkstall' | 'spicestall';

// A deep stall. The canvas stops short of the goods, the better to see them from the street.
export class Market extends Fishery {
  paint(kind: Stall): void {
    const [w, d] = this.align();
    this.scale = Math.min(1, w / 300, d / 200);
    for (const x of [-128, 128]) {
      for (const y of [-76, 14]) {
        const h = y < 0 ? 173 : 132;
        this.block(oak, x, y, 0, 10, 10, h);
        this.block(brass, x, y, h - 11, 12, 12, 5);
        this.orb(brass, x, y, h, 7);
      }
      this.rod(dark, 5, [x, -76, 165], [x, 14, 125]);
      this.rod(pine, 4, [x, -76, 97], [x, -26, 141]);
      this.block(oak, x, 73, 0, 11, 10, 49);
    }
    this.block(dark, 0, 10, 119, 264, 8, 7);
    this.block(dark, 0, -76, 160, 264, 8, 7);
    this.block(oak, 0, 71, 17, 255, 7, 10);
    this.block(dark, 0, 43, 39, 264, 70, 9);
    this.block(pine, 0, 43, 48, 271, 77, 6, 2);
    this.awning(kind);
    this[kind]();
    this.finish();
  }
  private awning(kind: Stall): void {
    const dye = { fishstall: [30, 97, 110] as Colour, fruitstall: green, silkstall: blue, spicestall: red }[kind];
    const n = kind === 'silkstall' ? 8 : 10, width = 276 / n;
    for (let i = 0; i < n; i++) {
      const x = i * width - 138, r = x + width, mid = (x + r) / 2;
      const light: Colour = kind === 'fishstall' ? [160, 222, 225] : kind === 'spicestall' ? brass : cream;
      const colour = i % 2 ? light : dye;
      for (let j = 0; j < 6; j++) {
        const a = j / 6, b = (j + 1) / 6;
        const z = 166 - 40 * a - 8 * Math.sin(Math.PI * a), t = 166 - 40 * b - 8 * Math.sin(Math.PI * b);
        const left = this.point(x, -76 + 90 * a, z), right = this.point(r, -76 + 90 * b, t);
        this.surface.triangle(colour, left, this.point(r, -76 + 90 * a, z), right);
        this.surface.triangle(colour, left, right, this.point(x, -76 + 90 * b, t));
      }
      // Stitched hems and a raised seam over each alternating strip.
      if (i % 2 === 0) {
        for (const u of [x, r]) {
          this.rod(cream, 1.1, [u, -76, 166], [u, -31, 138]);
          this.rod(cream, 1.1, [u, -31, 138], [u, 14, 126]);
        }
      }
      const tip = kind === 'silkstall' ? 100 : 103;
      this.carve(colour, [[x, 126, 0], [x, 114, 0], [mid, tip, 0], [r, 114, 0], [r, 126, 0]], 15, true);
      if (kind === 'silkstall') { this.orb(brass, mid, 15, tip, 2.7, 2.7, 5); }
    }
  }
  private fruitstall(): void {
    for (const [i, colour] of [red, lime, grape, peach].entries()) {
      const x = (i - 1.5) * 64;
      this.block(shadow, x, 42, 54, 59, 62, 7);
      for (const side of [-1, 1]) {
        this.block(oak, x + side * 29, 42, 54, 3, 61, 16);
        this.block(pine, x, 42 + side * 29, 54, 59, 4, 15);
      }
      for (let j = 0; j < 13; j++) {
        const u = x + (j < 9 ? j % 3 - 1 : j % 2 - 0.5) * 17;
        const v = 42 + (j < 9 ? Math.floor(j / 3) - 1 : Math.floor((j - 9) / 2) - 0.5) * 17;
        const z = j < 9 ? 68 : 81;
        this.orb(colour, u, v, z, 8.5, 8.5, 8);
        if (j % 3 === 0) { this.orb(green, u + 3, v, z + 8, 5, 2, 1); }
      }
    }
  }
  private silkstall(): void {
    for (const [i, colour] of [red, blue, green, grape, peach, cream].entries()) {
      const x = (i - 2.5) * 42;
      this.block(colour, x, 49, 54, 39, 69, 7);
      this.block(colour, x, 81, 11 + i % 3 * 6, 39, 6, 48 - i % 3 * 6);
      for (const z of [14, 21]) { this.block(brass, x, 85, z + i % 3 * 6, 39, 1, 3); }
      this.rod(colour, 17, [x, 13, 78], [x, 63, 78]);
      for (const y of [20, 54]) { this.rod(brass, 17.5, [x, y, 78], [x, y + 4, 78]); }
      this.rod(oak, 5, [x, 63, 78], [x, 68, 78]);
    }
  }
  private spicestall(): void {
    for (const [i, c] of [red, brass, green, cream, peach].entries()) {
      const x = (i - 2) * 51, y = i % 2 ? 32 : 56;
      this.turn(pine, x, y, 54, 17, 66, 24, 80, 21, 83, 24, 86, 24, 86, 20, 77, 19);
      this.turn(dark, x, y, 70, 23, 74, 23);
      this.turn(c, x, y, 79, 20, 85, 17, 98, 2, 98, 0);
      this.rod(oak, 2, [x + 4, y, 91], [x + 18, y - 14, 106]);
    }
  }
}
