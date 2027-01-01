import type { Colour } from './brush';
import { Solid } from './solid';

const oak: Colour = [142, 76, 38], dark: Colour = [84, 41, 27], honey: Colour = [198, 131, 62];
const gold: Colour = [231, 177, 78], red: Colour = [151, 46, 44], blue: Colour = [50, 72, 134];
const velvet: Colour = [71, 102, 166], reed: Colour = [215, 165, 98], cream: Colour = [255, 224, 164];

export class Rest extends Solid {
  paint(kind: 'windowseat' | 'settle' | 'daybed' | 'foldingbench'): void {
    const [w, d] = this.align();
    this.scale = Math.min(1, w / (kind === 'windowseat' ? 400 : 200), d / 100);
    if (kind === 'windowseat') { this.windowseat(); }
    else if (kind === 'foldingbench') { this.folding(); }
    else {
      for (const x of [-76, 76]) {
        for (const y of [-27, 27]) {
          this.turn(dark, x, y, 0, 7, 6, 7, 12, 4, 18, 6, 23, 5, 27, 6);
          this.turn(gold, x, y, 5, 7, 8, 7);
        }
      }
      this.block(dark, 0, 0, 22, 167, 68, 9, 2);
      this.block(honey, 0, 0, 28, 170, 69, 3);
      if (kind === 'settle') { this.settle(); }
      else { this.daybed(); }
    }
    this.finish();
  }
  // A box seat under the sill. The shelf at the end is low enough to take a book without standing up.
  private windowseat(): void {
    this.block(dark, 0, -2, 0, 394, 84, 29);
    this.block(honey, 0, -2, 29, 396, 87, 4, 2);
    for (const x of [-146, -48, 48, 146]) {
      this.block(oak, x, 41, 4, 91, 4, 21, 2);
      this.block(honey, x, 44, 8, 82, 2, 13);
      this.orb(gold, x, 46, 16, 3);
    }
    for (const x of [-124, -22, 80]) {
      this.block(blue, x, -1, 33, 101, 82, 10, 5);
      this.block(cream, x, -1, 40, 102, 83, 3, 1);
      this.block(velvet, x, -1, 43, 100, 81, 6, 3);
      for (const u of [-23, 23]) { this.orb(gold, x + u, 0, 49, 2.5, 2.5, 1); }
    }
    for (const x of [-176, 130]) {
      this.rod(red, 13, [x, -36, 52], [x, 33, 52]);
      for (const y of [-28, 23]) { this.rod(gold, 13.5, [x, y, 52], [x, y + 4, 52]); }
    }
    for (const y of [-39, 35]) { this.block(oak, 170, y, 33, 51, 6, 24); }
    this.block(honey, 170, -2, 57, 53, 82, 4);
    this.block(red, 170, -5, 61, 37, 51, 5, 2);
    this.block(gold, 170, -5, 66, 14, 19, 1);
  }
  private settle(): void {
    for (const x of [-80, 80]) {
      this.block(oak, x, -32, 29, 10, 10, 67);
      this.turn(honey, x, 28, 29, 6, 36, 4, 46, 5, 53, 5);
      this.block(oak, x, 0, 52, 12, 72, 7, 2);
      this.orb(gold, x, -32, 98, 6);
    }
    for (let i = -5; i <= 5; i++) { this.block(oak, i * 14, -31, 32, 10, 5, 52, 1); }
    this.block(dark, 0, -32, 78, 161, 10, 14, 2);
    this.block(honey, 0, -32, 89, 164, 12, 4);
    for (let x = -60; x <= 60; x += 30) { this.orb(gold, x, -26, 84, 3); }
    for (const x of [-48, 0, 48]) {
      this.block(red, x, 3, 31, 47, 57, 9, 4);
      this.orb(gold, x, 3, 40, 2, 2, 1);
    }
  }
  private daybed(): void {
    this.block(blue, 0, 0, 31, 166, 71, 15, 5);
    this.block(gold, 0, 0, 36, 167, 72, 2);
    for (let x = -35; x <= 65; x += 25) {
      for (const y of [-15, 15]) { this.orb(gold, x, y, 46, 2, 2, 1); }
    }
    for (const y of [-32, 32]) {
      this.rod(oak, 4, [-65, y, 28], [-88, y, 70]);
      this.orb(gold, -88, y, 70, 6);
    }
    this.rod(velvet, 16, [-64, -33, 62], [-64, 33, 62]);
    for (const y of [-27, 23]) { this.rod(gold, 16.5, [-64, y, 62], [-64, y + 4, 62]); }
    this.rod(cream, 5, [-64, 32, 62], [-64, 35, 62]);
    for (const x of [29, 47]) {
      this.block(velvet, x, 2, 46, 18, 76, 3);
      this.block(velvet, x, 38, 15, 18, 4, 33);
      this.block(gold, x, 40, 18, 18, 2, 4);
    }
  }
  private folding(): void {
    for (const x of [-69, 69]) {
      for (const y of [-32, 32]) {
        this.rod(oak, 5, [x, y, 2], [x, -y, 41]);
        this.rod(dark, 5, [-86, y, 41], [86, y, 41]);
      }
      this.rod(gold, 6, [x - 7, 0, 21], [x + 7, 0, 21]);
    }
    for (let x = -60; x <= 60; x += 12) {
      const c = x % 36 ? reed : red;
      this.rod(c, 6, [x, -32, 41], [x, 0, 33]);
      this.rod(c, 6, [x, 0, 33], [x, 32, 41]);
    }
  }
}
