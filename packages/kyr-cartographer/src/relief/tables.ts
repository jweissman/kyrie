import type { Colour } from './brush';
import { Solid } from './solid';

export type TableForm = 'trestle' | 'pedestal' | 'refectory' | 'parlour';
const oak: Colour = [149, 88, 45], walnut: Colour = [102, 55, 35], shadow: Colour = [61, 38, 28];
const brass: Colour = [206, 154, 77], cream: Colour = [221, 200, 158], wine: Colour = [144, 45, 49];

// All four tops meet the things laid on them at the same height. Another pair of legs carries
// each long span. A wider top moves the feet apart without making the legs any thicker.
export class Tables extends Solid {
  protected build(form: TableForm): void {
    const { facing, across, box: [, , w, h] } = this.it;
    const aligned = w === h || across === !!(facing % 2);
    this.angle = (aligned ? facing - 1 : across ? 0 : 1) * Math.PI / 2;
    const width = Math.max(w, h) * 100 - 28, depth = Math.min(w, h) * 100 - 24;
    if (form === 'pedestal') { this.round(width, depth); return; }
    const run = width - 28, spans = Math.max(1, Math.ceil(run / 185));
    for (let i = 0; i <= spans; i++) {
      const x = run * (i / spans - 0.5);
      if (form === 'trestle') { this.crossed(x, depth); }
      else if (form === 'refectory') { this.slabEnd(x, depth); }
      else { this.turned(x, depth); }
    }
    if (form === 'trestle' || form === 'refectory') {
      this.block(walnut, 0, 0, 14, run + 18, 6, 6);
      for (const x of [-run / 2 - 6, run / 2 + 6]) { this.block(oak, x, 0, 11, 3, 4, 13); }
    }
    this.boards(form, width, depth);
  }
  private crossed(x: number, depth: number): void {
    const half = depth / 2 - 10;
    for (const sign of [-1, 1]) {
      const u = x + sign * 2.8;
      this.rod(oak, 5, [u, sign * half, 3], [u, -sign * half * 0.76, 41]);
    }
    this.rod(brass, 3.4, [x - 9, 0, 24], [x + 9, 0, 24]);
    this.block(walnut, x, 0, 37, 14, depth - 10, 6);
  }
  private slabEnd(x: number, d: number): void {
    this.block(shadow, x, 0, 0, 17, d - 12, 5);
    this.block(walnut, x, 0, 5, 14, d - 18, 6);
    this.block(oak, x, 0, 11, 10, 14, 29);
    for (const side of [-1, 1]) {
      this.rod(walnut, 4, [x, side * 5, 17], [x, side * (d / 2 - 14), 40]);
    }
    this.block(walnut, x, 0, 37, 14, d - 14, 6);
  }
  private turned(x: number, d: number): void {
    for (const y of [13 - d / 2, d / 2 - 13]) {
      this.turn(walnut, x, y, 0, 5, 5, 6, 8, 3, 24, 4, 30, 7, 36, 5, 43, 6);
      this.turn(brass, x, y, 6, 5, 9, 5, 9, 3);
    }
  }
  private foot(x: number): void {
    this.turn(walnut, x, 0, 0, 21, 4, 21, 7, 13, 11, 7, 22, 6, 28, 10, 35, 7, 41, 19);
    this.turn(brass, x, 0, 9, 9, 12, 9, 12, 6, 32, 8, 35, 9);
    this.turn(oak, x, 0, 40, 21, 43, 24);
  }
  private round(w: number, d: number): void {
    const r = Math.min(w, d) / 2, run = w / 2 - r;
    const n = Math.ceil(run / 68);
    for (let i = 0; i <= n; i++) { this.foot(n ? run * (2 * i / n - 1) : 0); }
    for (const sign of [-1, 1]) {
      const x = sign * run;
      this.turn(oak, x, 0, 42, r - 4, 44, r, 47, r, 48, r - 2, 48, 0);
      this.turn(brass, x, 0, 48.1, r - 4, 48.1, r - 6);
      if (!run) { break; }
    }
    if (run) {
      this.block(oak, 0, 0, 42, run * 2, 2 * r - 2, 6.3);
      for (const s of [-1, 1]) { this.block(brass, 0, s * (r - 5), 48.3, run * 2, 2, 0.1); }
    }
  }
  private boards(form: TableForm, w: number, d: number): void {
    const fine = form === 'parlour';
    this.block(shadow, 0, 0, fine ? 34 : 41, w - 12, d - 12, fine ? 9 : 2);
    const n = Math.round(d / 23);
    for (let j = 0; j < n; j++) {
      const c = fine ? walnut : j % 2 ? oak : [164, 101, 57] as const;
      this.block(c, 0, (j + 0.5 - n / 2) * d / n, 43, w, d / n - 0.9, 5);
    }
    if (fine) {
      for (const s of [-1, 1]) {
        this.block(brass, 0, s * (d / 2 - 5), 48, w - 8, 1.6, 0.4);
        this.block(brass, s * (w / 2 - 5), 0, 48, 1.6, d - 8, 0.4);
      }
    }
    if (form === 'refectory') { this.runner(w, d); }
  }
  private runner(w: number, d: number): void {
    const width = Math.min(45, w * 0.43);
    this.block(wine, 0, 0, 48, width, d + 3, 1);
    for (const s of [-1, 1]) {
      this.block(wine, 0, s * (d / 2 + 1), 26, width, 1.5, 23);
      this.block(cream, 0, s * (d / 2 + 2), 29, width, 1, 2);
      this.block(brass, s * (width / 2 - 4), 0, 49, 2, d + 3, 0.3);
    }
  }
}
