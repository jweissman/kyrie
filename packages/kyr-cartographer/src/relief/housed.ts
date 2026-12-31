import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { ThingBrush, type Placed } from './thing-brush';

// What a great house or a workshop has in it that a hole in the ground has not.
export class Housed {
  // Whether it is one of these, and drawn.
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    return this.seated(kind, it, by) || this.lit(kind, it, by) || this.worked(kind, it, by);
  }
  private static seated(kind: StructureThing, { box, cx, cy, across, facing, dice }: Placed, by: ThingBrush): boolean {
    const [x, y, w, h] = box;
    switch (kind) {
      case 'sofa': {
        // Its back is to what it is turned from.
        const back = facing === 0 ? [0.3, 0.16, 0.12, 0.16] : facing === 1 ? [0.16, 0.3, 0.16, 0.12]
          : facing === 2 ? [0.12, 0.16, 0.3, 0.16] : [0.16, 0.12, 0.16, 0.3];
        by.box(box, [92, 42, 46], 0.44, 0.1, 0.12);
        by.box(box, [134, 62, 62], 0.3, back as unknown as [number, number, number, number], 0.08);
        return true;
      }
      case 'greatbed': {
        const head = facing % 2 ? [x + 0.3, facing === 1 ? y + 0.2 : y + h - 0.7, w - 0.6, 0.5] as const
          : [facing === 0 ? x + 0.2 : x + w - 0.7, y + 0.3, 0.5, h - 0.6] as const;
        by.box(box, [74, 48, 32], 0.34, 0.08, 0.04); by.box(box, [96, 56, 76], 0.42, 0.2, 0.08);
        by.box(head, [206, 196, 174], 0.48, 0, 0.1);
        for (const u of [x + 0.16, x
          + w - 0.16]) { for (const v of [y + 0.16, y + h - 0.16]) { by.round(u, v, 0.09, [104, 68, 44], 1.2); } }
        return true;
      }
      case 'piano':
        by.box(box, [34, 28, 28], 0.5, 0.08, 0.3); by.box(box, [52, 44, 44], 0.52, [0.3, 0.2, 0.3, 0.6], 0.2);
        by.box([x + 0.15, y + h - 0.42, w - 0.3, 0.26], [226, 220, 204], 0.5, 0, 0);
        for (let i = 1; i < (w - 0.3) * 6; i++) { by.on.line([[x + 0.15 + i / 6, y + h - 0.42],
          [x + 0.15 + i / 6, y + h - 0.26]], 0.03, { colour: [30, 24, 24] }); }
        return true;
      case 'billiard': {
        by.box(box, [88, 57, 36], 0.5, 0.06, 0.06); by.box(box, [48, 98, 70], 0.48, 0.24, 0.02);
        const balls: Colour[] = [[200, 60, 48], [236, 230, 214], [214, 170, 70]];
        for (const colour of balls) { by.round(x + dice.between(0.4, w - 0.4), y + dice.between(0.4, h - 0.4), 0.06,
          colour, 0.54); }
        return true;
      }
      case 'books':
        for (let i = 0; i < 3; i++) {
          by.box([cx - 0.2 + 0.03 * i, cy - 0.14 + 0.03 * i, 0.36, 0.27],
            ([[120, 58, 44], [74, 82, 66], [134, 106, 64]] as const)[i]!, 0.15 + 0.1 * i, 0, 0.02);
        }
        return true;
      case 'coffin':
        by.box(box, [44, 38, 44], 0.4, 0.14, 0.1); by.box(box, [74, 64, 72], 0.5, 0.24, 0.08);
        by.box(across ? [x + 0.3, cy - 0.04, w - 0.6, 0.08] : [cx - 0.04, y + 0.3, 0.08, h - 0.6], [146, 138, 128],
          0.52, 0, 0);
        return true;
      default: return false;
    }
  }
  private static lit(kind: StructureThing, { box, cx, cy, dice }: Placed, by: ThingBrush): boolean {
    switch (kind) {
      case 'lantern':
        by.box(box, [120, 112, 100], 0.6, 0.24, 0.06); by.glow(cx, cy, 0.15, [255, 214, 140], 0.72);
        by.light(cx, cy, 0.62, 4.2);
        return true;
      case 'candles':
        for (let i = 0; i < 4; i++) { by.candle(cx + dice.either(0.26), cy + dice.either(0.22),
          dice.between(-0.05, 0.12)); }
        by.light(cx, cy, 0.42, 2.8);
        return true;
      case 'panel':
        by.on.box([box[0] + 0.22, box[1] + 0.22, box[2] - 0.44, box[3] - 0.44],
          { colour: [255, 244, 255], high: 0.06, glow: true }, 0.04);
        by.light(cx, cy, 0.62, 4.2);
        return true;
      case 'console':
        by.box(box, [70, 70, 84], 0.5, 0.1, 0.06);
        by.on.box([box[0] + 0.3, box[1] + 0.32, box[2] - 0.6, box[3] - 0.64],
          { colour: [255, 240, 220], high: 0.52, glow: true }, 0.02);
        by.light(cx, cy, 0.35, 2.6);
        return true;
      default: return false;
    }
  }
  private static worked(kind: StructureThing, { box, cx, cy, across, dice }: Placed, by: ThingBrush): boolean {
    const [x, y, w, h] = box;
    switch (kind) {
      case 'tank': {
        const r = w / 2 - 0.12;
        by.round(cx, cy, r, [96, 112, 112], 1.44); by.round(cx, cy, r * 0.9, [124, 140, 138], 1.5);
        by.round(cx, cy, r * 0.72, [72, 84, 86], 1.46); by.dome([cx, cy, r * 0.24], [152, 162, 154], 1.62, 1.5);
        return true;
      }
      // A drum lying on its side, with a band about it at every square.
      case 'turbine':
        for (let i = 0; i < 5; i++) {
          const z = i / 4, off = 0.1 + 0.3 * z * z, inset = across ? [0.04, off, 0.04, off] : [off, 0.04, off, 0.04];
          by.box(box, [78 + 46 * z, 92 + 44 * z, 92 + 40 * z], 0.35 + 0.65 * z,
            inset as unknown as [number, number, number, number], 0.1);
        }
        for (let i = 1; i < Math.max(w, h); i++) {
          by.box(across ? [x + i - 0.05, y + 0.12, 0.1, h - 0.24] : [x + 0.12, y + i - 0.05, w - 0.24, 0.1],
            [150, 118, 72], 1.02, 0, 0);
        }
        return true;
      case 'machine':
        by.box(box, [72, 84, 88], 0.8, 0.06, 0.03); by.box(box, [94, 108, 110], 0.86, 0.2, 0.02);
        for (let i = 0; i < w * h * 2; i++) {
          by.round(x + dice.between(0.3, w - 0.3), y + dice.between(0.3, h - 0.3), 0.05,
            ([[230, 110, 60], [110, 220, 200], [60, 70, 74], [50, 58, 60]] as const)[Math.floor(dice.next() * 4)]!,
              0.9);
        }
        return true;
      case 'pipe':
        by.box(box, [104, 80, 56], 0.4, across ? [0, 0.28, 0, 0.28] : [0.28, 0, 0.28, 0], 0.1);
        by.box(box, [142, 112, 78], 0.46, across ? [0, 0.38, 0, 0.42] : [0.38, 0, 0.42, 0], 0.06);
        return true;
      case 'cage':
        for (let i = 0; i <= Math.max(w, h) * 4; i++) {
          by.box(across ? [x + i * 0.245, y + 0.4, 0.07, 0.2] : [x + 0.4, y + i * 0.245, 0.2, 0.07], [92, 92, 96],
            0.9, 0, 0);
        }
        return true;
      default: return false;
    }
  }
}
