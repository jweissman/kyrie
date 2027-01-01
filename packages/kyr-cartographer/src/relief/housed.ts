import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { Solid } from './solid';
import type { Placed, ThingBrush } from './thing-brush';

const oak: Colour = [119, 66, 39], dark: Colour = [66, 35, 26], gilt: Colour = [202, 147, 66];
const red: Colour = [142, 48, 53], wine: Colour = [84, 30, 40], linen: Colour = [220, 203, 164];
const ebony: Colour = [46, 32, 33], black: Colour = [21, 16, 21];

export class Housed extends Solid {
  private static readonly pieces = ['bed', 'greatbed', 'sofa', 'billiard', 'piano', 'throne', 'greatthrone'] as const;
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const piece = this.pieces.find(p => p === kind);
    if (!piece) { return false; }
    const f = new Housed(it, by);
    f[piece]();
    f.finish();
    return true;
  }
  private bed(): void { this.bedding(false); }
  private greatbed(): void { this.bedding(true); }
  private bedding(great: boolean): void {
    const [w, d] = this.align(great ? 'either' : 'deep');
    const x = w / 2 - 12, y = d / 2 - 12, z = great ? 31 : 21;
    const quilt: Colour = great ? [95, 52, 82] : [142, 61, 45];
    const edge: Colour = great ? [156, 100, 118] : [188, 116, 75];
    for (const a of [-x, x]) {
      for (const b of [-y, y]) {
        const top = great ? 118 : b < 0 ? 61 : 34;
        this.block(dark, a, b, 0, 12, 12, z);
        this.turn(oak, a, b, z, 7, z + 6, 7, top - 6, 4, top, 7, top, 0);
        this.orb(great ? gilt : oak, a, b, top + 4, 6);
      }
    }
    this.block(oak, 0, -y, z - 6, 2 * x, 9, 42, 3);
    this.block(oak, 0, y, z - 8, 2 * x, 8, 19, 3);
    this.block(dark, 0, 0, z - 10, w - 18, 2 * y, 11);
    this.block(linen, 0, 0, z, w - 23, 2 * y - 7, 13, 5);
    const n = great ? 2 : 1, span = (w - 33) / n;
    for (let i = 0; i < n; i++) {
      this.block([247, 230, 194], (i + 0.5 - n / 2) * span, 26 - y, z + 12, span - 4, 35, 14, 7);
    }
    this.block(quilt, 0, 21, z - 3, w - 13, 2 * y - 52, 21, 7);
    this.block(edge, 0, 57 - y, z + 16, w - 19, 18, 7, 3);
    for (const b of [y - 26, y - 19, 60 - y]) {
      this.block(great ? gilt : linen, 0, b, z + (b === 60 - y ? 23 : 18), w - 27, 3, 1);
    }
    if (great) { this.brocade(x, y, z); }
    else {
      for (const a of [-1, 1]) {
        this.block(edge, a * (x - 9), 19, z + 18, 3, 2 * y - 74, 0.6);
        for (const b of [-1, 1]) {
          this.rod(edge, 1.5, [0, 19 + b * 17, z + 18], [a * 13, 19, z + 18]);
        }
      }
    }
  }
  private brocade(x: number, y: number, z: number): void {
    this.rod(oak, 4, [-x, -y, 109], [x, -y, 109]);
    this.block(gilt, 0, -y, z + 32, 2 * x, 11, 3, 1);
    const span = x > 130 ? 3 : 1;
    for (let i = 0; i < span; i++) {
      const a = (i - (span - 1) / 2) * 2 * x / span;
      this.block(dark, a, -y, z + 3, 2 * x / span - 15, 11, 23, 2);
      this.block(oak, a, -y, z + 6, 2 * x / span - 23, 13, 17, 3);
    }
    for (const s of [-1, 1]) {
      this.rod(oak, 4, [s * x, -y, 109], [s * x, y, 109]);
      for (const u of [0, 7, 14]) {
        this.rod([116, 46, 70], 7, [s * (x - u), -y, 111], [s * (x - u / 2), -y + 5, 53], 4);
      }
      this.block(gilt, s * (x - 7), -y + 8, 65, 22, 9, 5);
      this.block([161, 99, 106], s * (x - 13), 27, z + 18, 4, 2 * y - 103, 1);
      for (const t of [-1, 1]) {
        this.rod(gilt, 1.9, [0, 20 + s * 26, z + 18], [t * 22, 20, z + 18]);
        if (x > 130) {
          this.rod([161, 99, 106], 2, [0, 20 + s * 51, z + 18], [t * 61, 20, z + 18]);
          this.orb(gilt, t * 80, 20 + s * 8, z + 18, 4, 4, 2);
        }
      }
    }
    this.orb(gilt, 0, 20, z + 18, 7, 7, 2);
  }
  private sofa(): void {
    const [w] = this.align(), x = w / 2 - 20, n = Math.max(1, Math.round(w / 100));
    this.block(dark, 0, 0, 11, w - 24, 75, 9, 3);
    this.block(wine, 0, 0, 19, w - 20, 74, 11);
    this.block(wine, 0, -30, 26, w - 24, 19, 44, 6);
    for (let i = 0; i < n; i++) {
      const span = (2 * x - 21) / n, a = (i - n / 2 + 0.5) * span;
      this.block(red, a, -24, 31, span - 1, 21, 38, 6);
      this.block(red, a, 10, 29, span - 1, 58, 13, 6);
      for (const b of [-1, 1]) { this.orb(wine, a + b * span / 5, -15, 55, 3); }
    }
    for (const a of [-x, x]) {
      for (const b of [-31, 31]) { this.turn(oak, a, b, 0, 5, 9, 8, 14, 6); }
      this.block(wine, a, 4, 23, 19, 68, 26);
      this.rod(red, 12, [a, -34, 49], [a, 38, 49]);
      this.orb(gilt, a, 38, 49, 6, 3, 6);
      this.block(oak, a, 0, 14, 13, 74, 4);
      this.block(gilt, a, 0, 17, 14, 72, 2);
    }
  }
  private billiard(): void {
    const [w, d] = this.align(), a = w / 2 - 16, b = d / 2 - 16;
    for (const x of [-a, 0, a]) {
      for (const y of [-b, b]) {
        this.turn(dark, x, y, 0, 10, 6, 11, 12, 7, 24, 12, 33, 10, 40, 13);
        this.turn(gilt, x, y, 7, 11, 10, 10);
        this.turn(black, x, y, 56, 10, 59, 10, 59, 0);
      }
    }
    this.block(dark, 0, 0, 33, w - 21, d - 21, 13);
    this.block(gilt, 0, 0, 44, w - 16, d - 16, 3);
    this.block([25, 68, 58], 0, 0, 47, w - 23, d - 23, 8);
    this.block([39, 112, 87], 0, 0, 55, w - 42, d - 42, 1);
    for (const s of [-1, 1]) {
      this.block(oak, 0, s * b, 47, w - 13, 17, 11, 3);
      this.block(oak, s * a, 0, 47, 17, d - 32, 11, 3);
    }
    for (const s of [-1, 1]) {
      for (let i = -3; i <= 3; i++) {
        if (i) { this.orb(linen, i * a / 4, s * (b + 4), 58, 2.4); }
      }
    }
    this.rod(linen, 3, [-a + 16, b - 14, 60], [a * 0.25, b * 0.36, 60], 1.5);
    this.rod(dark, 4, [-a + 16, b - 14, 60], [-0.63 * a, b - 24, 60], 3);
    for (const [x, y, c] of [[-0.45, 0, linen], [0.41, -0.3, red], [0.58, -0.1, gilt]] as const) {
      this.orb(c, a * x, b * y, 65, 8);
    }
  }
  private piano(): void {
    const [w, d] = this.align(), a = w / 2 - 12, b = d / 2 - 12;
    for (const x of [-a + 9, a - 9]) {
      for (const y of [-b + 12, b - 12]) {
        this.turn(ebony, x, y, 0, 6, 6, 8, 13, 5, 42, 10, 51, 8);
        this.turn(gilt, x, y, 4, 8, 8, 8);
      }
    }
    this.block(ebony, 0, 0, 43, 2 * a, 2 * b, 10, 3);
    this.block(ebony, 0, -17, 51, 2 * a, 2 * b - 34, 24);
    this.block(gilt, 0, -17, 75, 2 * a, 2 * b - 34, 3);
    this.block([62, 41, 38], 0, -17, 78, 2 * a + 5, 2 * b - 29, 6, 3);
    this.block(black, 0, b - 15, 52, 2 * a - 18, 32, 3);
    const n = w >= 250 ? 35 : 21, span = (2 * a - 20) / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * span;
      this.block([245, 231, 200], x, b - 14, 54, span - 0.65, 29, 5, 0.8);
      if (i % 7 !== 2 && i % 7 !== 6) { this.block(black, x + span / 2, b - 20, 59, span * 0.65, 16, 5); }
    }
    this.block(ebony, 0, b - 22, 9, 20, 10, 35);
    for (const x of [-6, 6]) { this.rod(gilt, 3, [x, b - 22, 9], [x, b + 4, 6]); }
    for (const s of [-1, 1]) {
      this.block(oak, s * (a - 7), -17, 84, 2, 2 * b - 49, 1);
      this.block(oak, 0, -17 + s * (b - 25), 84, 2 * a - 12, 2, 1);
    }
    for (const x of [-16, 16]) {
      this.block(linen, x, b - 59, 84, 31, 40, 3);
      for (let i = 0; i < 4; i++) { this.block(dark, x, b - 70 + i * 7, 87, 22, 1.6, 1); }
    }
  }
  private throne(): void { this.seat(false); }
  private greatthrone(): void { this.seat(true); }
  private seat(great: boolean): void {
    const [w, d] = this.align(), { face } = this.it, frame = great ? gilt : oak;
    this.block(face, 0, 0, 0, w - 6, d - 6, 12, 5);
    if (great) { this.block(face, 0, 0, 12, w - 37, d - 37, 14, 5); }
    this.lift = great ? 0.26 : 0.12;
    this.scale = great ? 1.54 : 1;
    this.block(dark, 0, 0, 21, 78, 62, 13);
    this.block(red, 0, 3, 33, 65, 54, 11, 5);
    this.block(frame, 0, -28, 28, 83, 13, 74, 5);
    this.block(wine, 0, -22, 39, 62, 10, 55, 5);
    for (const s of [-1, 1]) {
      const x = s * 37;
      for (const y of [-29, 25]) {
        const h = y < 0 ? 103 : 56;
        this.block(frame, x, y, 0, 11, 11, h, 3);
        this.orb(gilt, x, y, h, 6);
      }
      this.block(frame, x, 0, 51, 13, 66, 8, 3);
      this.rod(gilt, 4, [x, -29, 98], [0, -29, 115]);
      for (const t of [-1, 1]) { this.rod(gilt, 2, [0, -15, 70 + t * 16], [s * 11, -15, 70]); }
    }
    this.orb(gilt, 0, -29, 115, 6);
  }
}
