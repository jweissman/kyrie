import type { Colour } from './brush';
import { Solid } from './solid';

export type Chair = 'ladder' | 'fan' | 'curule' | 'caned';
const oak: Colour = [159, 93, 47], dark: Colour = [88, 48, 31], gold: Colour = [221, 166, 78];
const reed: Colour = [203, 157, 94], blue: Colour = [53, 102, 122], red: Colour = [157, 49, 47];

export class Seats extends Solid {
  paint(form: Chair): void {
    this.angle = (this.it.facing - 1) * Math.PI / 2;
    this.block(dark, 0, 0, 27, 50, 47, 6);
    if (form === 'curule') { this.folding(); }
    else {
      for (const x of [-20, 20]) {
        this.rod(dark, 3.5, [x, 22, 1], [x, 17, 30]);
        this.rod(oak, 3.5, [x, -22, 1], [x, -19, 32]);
        this.rod(oak, 2, [x, -21, 12], [x, 20, 12]);
        if (form !== 'fan') {
          this.rod(oak, 3, [x, -19, 32], [x, -28, 76]);
          this.turn(gold, x, -28, 76, 4, 80, 3, 80, 0);
        }
      }
      if (form === 'fan') { this.fan(); }
      if (form === 'caned') { this.cane(); }
      if (form === 'ladder') { this.ladder(); }
    }
    this.finish();
  }
  private ladder(): void {
    for (let i = 0; i < 3; i++) {
      this.block(oak, 0, -22 - i * 2.7, 42 + i * 13, 40, 4, 7);
      this.block(i % 2 ? dark : oak, 0, 13 * i - 13, 33, 43, 12, 3);
    }
  }
  private fan(): void {
    for (let i = -3; i <= 3; i++) {
      const tip = 78 - i * i * 1.15;
      this.rod(oak, 2, [i * 4, -19, 32], [i * 9, -29, tip]);
      if (i > -3) { this.rod(dark, 4, [(i - 1) * 9, -29, 78 - (i - 1) ** 2 * 1.15], [i * 9, -29, tip]); }
    }
    this.orb(blue, 0, 1, 34, 24, 21, 5);
  }
  private folding(): void {
    for (const y of [-18, 18]) {
      for (const s of [-1, 1]) { this.rod(oak, 3.8, [s * 26, y, 2], [-s * 28, y, 48]); }
      this.rod(gold, 5, [0, y - 5, 24], [0, y + 5, 24]);
    }
    for (const x of [-28, 28]) { this.rod(dark, 5, [x, -23, 49], [x, 23, 49]); }
    this.block(red, 0, 0, 33, 45, 44, 5);
    this.block(red, 0, -19, 48, 55, 5, 11);
    this.block(gold, 0, -19, 57, 55, 6, 2);
  }
  private cane(): void {
    for (let i = -2; i <= 2; i++) {
      this.rod(reed, 1.9, [i * 7, -20, 34], [i * 7, -27, 71]);
      this.block(reed, 0, -24 - i * 1.4, 53 + i * 7, 40, 3, 3);
      this.block(reed, i * 8, 0, 33, 7, 40, 2);
    }
    this.block(dark, 0, -27, 69, 43, 6, 6);
    for (const x of [-20, 20]) {
      this.rod(oak, 3, [x, -23, 49], [x, 20, 49]); this.rod(oak, 3, [x, 17, 32], [x, 17, 49]);
    }
  }
}
