import { Candles } from '../candles';
import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { Solid } from './solid';
import type { Placed, ThingBrush } from './thing-brush';

const iron: Colour = [63, 69, 77], steel: Colour = [147, 164, 164], dark: Colour = [36, 39, 45];
const copper: Colour = [163, 91, 48], brass: Colour = [213, 156, 74], green: Colour = [79, 110, 111];
const light: Colour = [171, 248, 226], fire: Colour = [255, 181, 78];

export class Ironwork extends Solid {
  private static readonly pieces = ['brazier', 'lantern', 'panel', 'console', 'pipe', 'turbine', 'tank', 'machine',
    'cage'] as const;
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    if (kind === 'candles') {
      for (const { x, y, height } of Candles.wax) { by.candle(it.cx + x, it.cy + y, height - 0.24); }
      by.light(it.cx, it.cy, 0.42, 2.8);
      return true;
    }
    const piece = this.pieces.find(p => p === kind);
    if (!piece) { return false; }
    const f = new Ironwork(it, by);
    if (piece === 'cage') { f.liftCage(); }
    else { f[piece](); }
    f.finish();
    return true;
  }
  private brazier(): void {
    for (const x of [-24, 24]) {
      for (const y of [-23, 23]) {
        this.rod(iron, 6, [x, y, 3], [x * 0.56, y * 0.56, 37], 4);
        this.orb(copper, x, y, 5, 7, 7, 5);
      }
    }
    this.turn(iron, 0, 0, 27, 18, 38, 26, 55, 36, 62, 36, 62, 28, 48, 22);
    this.turn(brass, 0, 0, 54, 37, 59, 37, 61, 36);
    this.surface.glows = true;
    this.turn([199, 64, 23], 0, 0, 57, 29, 59, 0);
    for (let i = 0; i < 8; i++) {
      const x = 19 * Math.cos(i * Math.PI / 4), y = 19 * Math.sin(i * Math.PI / 4);
      this.orb(i % 3 ? [238, 113, 39] : [116, 48, 28], x, y, 60, 8, 8, 6);
      if (!this.by.cold && i % 2) {
        this.rod(fire, 8, [x * 0.6, y * 0.6, 60], [x * 0.8, y * 0.8, 78 + i], 0);
      }
    }
    if (!this.by.cold) { this.orb([255, 216, 117], 0, 0, 68, 10, 9, 14); }
    this.by.burns([this.it.cx, this.it.cy], [0.95, 6], { wide: 0.27, high: 0.6 });
  }
  private lantern(): void {
    this.turn(iron, 0, 0, 0, 27, 9, 27, 15, 21, 15, 0);
    this.surface.glows = true;
    this.turn([255, 211, 123], 0, 0, 14, 20, 54, 20, 54, 0);
    this.surface.glows = false;
    for (let i = 0; i < 6; i++) {
      const x = 21 * Math.cos(i * Math.PI / 3), y = 21 * Math.sin(i * Math.PI / 3);
      this.turn(iron, x, y, 12, 2.6, 56, 2.6);
    }
    this.turn(copper, 0, 0, 52, 28, 57, 28, 68, 11, 74, 10, 74, 0);
    this.turn(brass, 0, 0, 53, 29, 56, 29);
    for (const x of [-1, 1]) {
      this.rod(iron, 2, [23 * x, 0, 56], [15 * x, 0, 91]);
      this.rod(iron, 2, [15 * x, 0, 91], [0, 0, 95]);
    }
    this.by.light(this.it.cx, this.it.cy, 0.62, 4.2);
  }
  private panel(): void {
    this.block(iron, 0, 0, 0, 81, 81, 9, 5);
    this.block(brass, 0, 0, 8, 71, 71, 4, 2);
    this.block(dark, 0, 0, 12, 65, 65, 1);
    for (const x of [-36, 36]) {
      for (const y of [-36, 36]) { this.orb(steel, x, y, 8, 2.6); }
    }
    this.surface.glows = true;
    for (const x of [-15, 15]) {
      for (const y of [-15, 15]) { this.block(light, x, y, 13, 25, 25, 2, 2); }
    }
    this.surface.glows = false;
    this.turn(iron, 0, 0, 13, 16, 17, 16, 17, 12, 13, 12);
    this.turn(brass, 0, 0, 16, 9, 20, 9, 21, 7, 21, 0);
    this.by.light(this.it.cx, this.it.cy, 0.62, 4.2);
  }
  private console(): void {
    const [w, d] = this.align();
    this.block(iron, 0, 0, 0, w - 40, d - 38, 43, 4);
    this.block(steel, 0, 0, 43, w - 17, d - 19, 10, 5);
    this.block(dark, 0, 0, 53, w - 29, d - 32, 4, 2);
    this.surface.glows = true;
    this.block(light, 0, -10, 57, w - 50, 31, 2);
    this.surface.glows = false;
    for (let x = 30 - w / 2; x < w / 2 - 25; x += 13) {
      this.block(x < 0 ? steel : fire, x, 19, 57, 8, 9, 5);
      this.block(green, x, -12, 59, 5, this.it.dice.between(3, 19), 1);
    }
    this.by.light(this.it.cx, this.it.cy, 0.35, 2.6);
  }
  private pipe(): void {
    const [w] = this.align();
    this.rod(copper, 21, [-w / 2, 0, 30], [w / 2, 0, 30]);
    const intervals = Math.ceil(w / 100);
    for (let i = 0; i <= intervals; i++) {
      const x = (w - 24) * (i / intervals - 0.5);
      this.block(iron, x, 0, 0, 18, 68, 12, 3);
      this.rod(iron, 27, [x - 7, 0, 30], [x + 7, 0, 30]);
      this.rod(brass, 28, [x - 3, 0, 30], [x + 3, 0, 30]);
    }
    if (w < 180) { return; }
    // The valve sits between flanges, with daylight under its handwheel.
    const x = intervals % 2 ? 0 : (w - 24) / (2 * intervals);
    this.turn(brass, x, 0, 43, 13, 53, 13, 56, 5, 72, 5, 72, 0);
    this.turn([152, 45, 32], x, 0, 65, 25, 71, 25, 71, 19, 65, 19);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      this.rod(brass, 2.6, [x, 0, 68], [x + 20 * Math.cos(a), 20 * Math.sin(a), 68]);
    }
  }
  private turbine(): void {
    const [w, d] = this.align(), r = Math.min(54, d * 0.39);
    this.block(iron, 0, 0, 0, w - 20, r * 2, 26, 7);
    this.rod(green, r, [15 - w / 2, 0, r + 13], [w / 2 - 15, 0, r + 13]);
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5, y = r * Math.cos(a), z = r + 13 + r * Math.sin(a);
      this.rod(steel, 4, [23 - w / 2, y, z], [w / 2 - 23, y, z]);
    }
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 17), z = r + 13;
      this.rod(copper, r + 8, [x - 6, 0, z], [x + 6, 0, z]);
      this.rod(brass, r + 9, [x - 2, 0, z], [x + 2, 0, z]);
      this.rod(iron, r / 2, [x, 0, z], [s * w / 2, 0, z]);
    }
  }
  private tank(): void {
    const [w, d] = this.align(), r = Math.min(d * 0.39, 68);
    if (w >= 4 * r) {
      for (const z of [28, 91]) { this.rod(copper, 8, [-w / 4, 0, z], [w / 4, 0, z]); }
    }
    for (const x of w >= 4 * r ? [-w / 4, w / 4] : [0]) {
      this.turn(green, x, 0, 0, r, 116, r, 126, r - 9, 126, 0);
      for (const z of [5, 55, 108]) { this.turn(steel, x, 0, z, r + 3, z + 7, r + 3, z + 8, r); }
      this.turn(dark, x, 0, 126, 23, 131, 22, 131, 0);
      this.turn(brass, x, 0, 131, 16, 136, 16, 136, 10, 131, 10);
      this.rod(brass, 3, [x - 14, 0, 136], [x + 14, 0, 136]);
      this.block(dark, x, r, 18, 17, 10, 82, 2);
      this.block([106, 191, 193], x, r + 5, 20, 8, 3, 52);
      for (const z of [18, 96]) { this.block(brass, x, r + 2, z, 20, 14, 6, 2); }
      for (let z = 32; z < 96; z += 13) { this.block(steel, x + 6, r + 7, z, 6, 2, 2); }
    }
  }
  private machine(): void {
    const [w, d] = this.align(), a = w / 2 - 20, b = d / 2 - 20;
    this.block(iron, 0, 0, 0, w - 12, d - 12, 17, 6);
    this.block(green, 0, 0, 16, w - 24, d - 24, 58, 5);
    this.block(dark, 0, 0, 74, w - 31, d - 31, 4);
    for (let x = -a + 6; x < a; x += 16) { this.block(iron, x, b + 8, 24, 7, 5, 32); }
    for (const s of [-1, 1]) {
      const x = s * a * 0.5, y = s * b * 0.35, r = Math.min(a * 0.4, b * 0.52);
      this.turn(copper, x, y, 78, r, 89, r, 93, r - 4, 93, 0);
      for (let i = 0; i < 8; i++) {
        const t = i * Math.PI / 4;
        this.rod(steel, 4, [x, y, 94], [x + r * Math.cos(t), y + r * Math.sin(t), 94]);
      }
      this.orb(brass, x, y, 96, 8);
      this.rod(steel, 7, [x, -y, 78], [x, -y, 104]);
      this.rod(steel, 7, [x, -y, 104], [0, -y, 104]);
      this.rod(steel, 7, [0, -y, 104], [0, 0, 104]);
    }
  }
  private liftCage(): void {
    const [w, d] = this.align(), a = w / 2 - 11, b = d / 2 - 11;
    this.block(dark, 0, 0, 0, w - 9, d - 9, 9, 3);
    for (const s of [-1, 1]) {
      for (const z of [9, 92]) {
        this.block(iron, 0, s * b, z, w - 11, 10, 9, 2);
        this.block(iron, s * a, 0, z, 10, d - 11, 9, 2);
      }
      for (const t of [-1, 1]) {
        this.block(iron, s * a, t * b, 9, 11, 11, 95, 2);
        this.orb(brass, s * a, t * b, 103, 5);
      }
      for (let i = 1; i < d / 20; i++) {
        this.rod(steel, 2.5, [s * a, i * b * 40 / d - b, 17], [s * a, i * b * 40 / d - b, 94]);
      }
      for (let i = 1; i < w / 20; i++) {
        const x = i * a * 40 / w - a;
        this.rod(steel, 2.5, [x, s * b, 17], [x, s * b, 94]);
        this.rod(iron, 2.5, [x, s * b, 97], [x, 0, 97]);
      }
    }
    this.block(iron, 0, 0, 95, 2 * a, 8, 7);
    this.block(copper, 0, b, 41, 22, 9, 21, 2);
    this.orb(brass, 0, b + 5, 51, 5);
  }
}
