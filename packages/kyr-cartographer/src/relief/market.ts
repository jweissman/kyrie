import type { Colour } from './brush';
import { Fishery } from './fishery';

const oak: Colour = [147, 86, 44], pine: Colour = [204, 142, 77], dark: Colour = [81, 43, 29];
const brass: Colour = [245, 182, 73], cream: Colour = [248, 224, 163], shadow: Colour = [52, 37, 34];
const red: Colour = [182, 45, 38], green: Colour = [30, 116, 87], blue: Colour = [42, 87, 146];
const grape: Colour = [102, 54, 113], lime: Colour = [155, 184, 58], peach: Colour = [240, 112, 37];

export type Stall = 'breadstall' | 'potstall' | 'bookstall' | 'flowerstall' | 'cheesestall'
  | 'fishstall' | 'fruitstall' | 'silkstall' | 'spicestall';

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
    const dye = { breadstall: [175, 73, 29] as Colour, potstall: [26, 123, 144] as Colour, bookstall: grape,
      flowerstall: [182, 56, 96] as Colour, cheesestall: [206, 142, 19] as Colour,
      fishstall: [30, 97, 110] as Colour, fruitstall: green, silkstall: blue, spicestall: red }[kind];
    const n = kind === 'silkstall' ? 8 : kind === 'bookstall' || kind === 'potstall' ? 6 : 10, width = 276 / n;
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
      const tip = kind === 'silkstall' ? 100 : kind === 'bookstall' || kind === 'breadstall' ? 114 : 103;
      this.carve(colour, [[x, 126, 0], [x, 114, 0], [mid, tip, 0], [r, 114, 0], [r, 126, 0]], 15, true);
      if (kind === 'silkstall') { this.orb(brass, mid, 15, tip, 2.7, 2.7, 5); }
    }
  }
  private breadstall(): void {
    for (const x of [-90, 0, 90]) {
      this.block(oak, x, 45, 54, 79, 62, 4, 5);
      for (const y of [23, 44, 65]) {
        if (!x) {
          for (const u of [-21, 0, 21]) { this.orb(brass, u, y, 64, 10, 10, 8); }
          continue;
        }
        this.orb(x > 0 ? peach : [192, 105, 35], x, y, 64, 34, 10, 10);
        for (const d of [-15, 0, 15]) {
          this.rod(cream, 1.6, [x + d - 4, y - 6, 72], [x + d + 4, y + 6, 72]);
        }
      }
    }
  }
  private potstall(): void {
    for (const [i, c] of ([blue, peach, green, cream, blue] as const).entries()) {
      const x = 50 * (i - 2), h = i % 2 ? 102 : 89;
      this.turn(c, x, 36, 54, 12, 68, 21, h - 14, 18, h - 4, 11, h, 14, h, 9, h - 9, 9);
      this.turn(shadow, x, 36, h - 8, 9, h - 8, 0);
      this.turn(brass, x, 36, 67, 21, 70, 21);
      this.turn(i % 2 ? cream : peach, x, 67, 54, 7, 66, 15, 66, 13, 57, 6, 57, 0);
    }
  }
  private flowerstall(): void {
    for (const [i, c] of ([red, cream, grape, brass, red] as const).entries()) {
      const x = 50 * (i - 2);
      this.turn(green, x, 47, 54, 13, 78, 17, 78, 14);
      this.turn(brass, x, 47, 71, 17, 74, 17);
      for (let j = 0; j < 7; j++) {
        const a = j * Math.PI / 3, u = x + (j === 6 ? 0 : 16 * Math.cos(a)), y = 47 + 17 * Math.sin(a);
        const z = j === 6 ? 106 : 94;
        this.rod(lime, 2, [x, 47, 75], [u, y, z]);
        this.orb(c, u, y, z, 9, 9, 8);
        this.orb(brass, u, y, z + 7, 3);
      }
    }
  }
  private bookstall(): void {
    for (const [i, x] of [-87, 87].entries()) {
      for (const [j, c] of (i ? [red, green, blue] : [grape, blue, red]).entries()) {
        const z = 54 + j * 10, u = x + j % 2 * 5;
        this.block(c, u, 46, z, 53, 55, 10);
        this.block(cream, u + 2, 47, z + 2, 50, 55, 6);
        this.block(brass, u, 46, z + 10, 20, 16, 1);
      }
    }
    for (const s of [-1, 1]) {
      this.block(green, 24 * s, 45, 54, 49, 62, 4);
      this.block(cream, 23 * s, 45, 58, 45, 58, 8);
      for (let i = 0; i < 5; i++) { this.block(i ? dark : red, 23 * s, 25 + i * 8, 66, i ? 32 : 19, 2, 1); }
    }
  }
  private cheesestall(): void {
    for (const x of [-95, -32, 32, 95]) {
      for (let i = 0; i < (x < 0 ? 2 : 1); i++) {
        const z = 54 + i * 16;
        this.turn(x < 0 ? red : brass, x, 35, z, 20, z + 3, 24, z + 14, 24, z + 16, 21, z + 16, 0);
        this.turn(cream, x, 35, z + 16, 12, z + 16.5, 0);
      }
    }
    for (const x of [0, 42, 84]) {
      this.relief(cream, [[x, 81, 0], [x + 34, 81, 0], [x + 9, 60, 0]], 70, 16);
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
