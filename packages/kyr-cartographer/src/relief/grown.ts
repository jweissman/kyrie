import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { ThingBrush, type Placed } from './thing-brush';

type Crown = readonly [dark: Colour, light: Colour];

// What grows in a garden or stands on the land, and what a garden is laid out about.
export class Grown {
  private static readonly crowns: Partial<Record<StructureThing, Crown>> = {
    tree: [[30, 54, 28], [98, 134, 62]], blossom: [[120, 62, 84], [246, 200, 212]],
    oldtree: [[104, 66, 28], [255, 208, 108]], willow: [[40, 66, 40], [140, 168, 96]] };
  private static readonly petals: readonly Colour[] = [[214, 92, 104], [232, 206, 120], [226, 222, 234],
    [150, 112, 196]];
  private constructor(private readonly by: ThingBrush, private readonly it: Placed) {}
  // Whether it is one of these, and drawn.
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const grown = new Grown(by, it), crown = this.crowns[kind];
    if (crown) { grown.tree(kind, crown); return true; }
    switch (kind) {
      case 'cypress': grown.cypress(); return true;
      case 'fir': grown.fir(); return true;
      case 'palm': grown.palm(); return true;
      case 'hedge': grown.hedge(); return true;
      case 'plant': grown.plant(); return true;
      case 'flowers': grown.flowers(); return true;
      case 'lily': case 'koi': grown.afloat(kind); return true;
      case 'rock': grown.rock(); return true;
      case 'fountain': grown.fountain(); return true;
      default: return false;
    }
  }
  // Boughs about a middle, each a cloud of its own, dark beneath and lit from the upper left.
  private tree(kind: StructureThing, [dark, light]: Crown): void {
    const { by, it: { box: [, , w], cx, cy, dice } } = this, wide = Math.max(1.05, w / 2), turn = dice.next() * 2;
    if (kind === 'blossom') { this.fallen(wide); }
    by.round(cx, cy, 0.16, [84, 62, 48], 0.8);
    const boughs = [...Array.from({ length: 6 }, (_, i): [number, number, number] => {
      const at = i * 1.047 + turn;
      return [cx + 0.56 * wide * Math.cos(at), cy + 0.56 * wide * Math.sin(at), wide * dice.between(0.36, 0.52)];
    }), [cx, cy, wide * 0.6] as [number, number, number]];
    for (const [i, [x, y, r]] of boughs.entries()) {
      const top = 0.78 + (i === 6 ? 0.26 : 0.04) + 0.07 * wide, n = Math.round((7 + 9 * r * r) * by.fine);
      by.dome([x, y, r * 0.92], ThingBrush.between(dark, light, 0.12), top - 0.12, top - 0.4);
      for (let k = 0; k < n; k++) {
        const z = k / n, far = r * (0.95 - 0.5 * z) * Math.sqrt(dice.next()), at = dice.next() * 6.283;
        by.dome([x - 0.2 * r * z + far * Math.cos(at), y - 0.24 * r * z + far * Math.sin(at),
          Math.min(0.3, 0.16 + r * 0.14) * dice.between(0.75, 1.2) / Math.sqrt(by.fine)],
        ThingBrush.between(dark, light, Math.min(1, Math.max(0, z * 0.9 + dice.either(0.14)))), top - 0.1 + 0.22 * z,
          top - 0.3 + 0.2 * z);
      }
    }
  }
  private fallen(wide: number): void {
    const { by, it: { cx, cy, dice } } = this;
    for (let i = 0; i < 26 * wide * by.fine; i++) {
      const at = dice.next() * 6.283, far = wide * dice.between(0.6, 1.7);
      by.lies.round(cx + far * Math.cos(at), cy + far * Math.sin(at), 0.05, { colour: [246, 206, 216], dark: 0.85 });
    }
  }
  private cypress(): void {
    const { by, it: { cx, cy } } = this;
    for (let i = 0; i < 6; i++) {
      const z = i / 5;
      by.dome([cx - 0.05 * z, cy - 0.04 * z, 0.42 * (1 - z * 0.84)], [24 + 34 * z, 54 + 46 * z, 32 + 20 * z], 0.62
        + 1.1 * z, 0.4 + 1.05 * z);
    }
  }
  private fir(): void {
    const { by, it: { cx, cy } } = this;
    for (let i = 0; i < 7; i++) {
      const z = i / 6, r = 0.95 * (1 - z) + 0.07;
      by.on.shape(Array.from({ length: 18 }, (_, k) => {
        const far = r * (k % 2 ? 1 : 0.62), at = k * Math.PI / 9 + i * 0.2;
        return [cx + far * Math.cos(at), cy + far * Math.sin(at)] as const;
      }), { colour: [34 + 140 * z * z, 58 + 128 * z * z, 52 + 138 * z * z], high: 0.35 + 1.1 * z });
    }
  }
  private palm(): void {
    const { by, it: { cx, cy, dice } } = this;
    by.round(cx, cy, 0.13, [116, 84, 52], 1.1);
    for (let i = 0; i < 9; i++) {
      const at = i * 0.698 + dice.next() * 0.3;
      for (let k = 8; k >= 0; k--) {
        const z = k / 8, turn = at + 0.25 * z;
        by.round(cx + 1.15 * z * Math.cos(turn), cy + 1.15 * z * Math.sin(turn), 0.16 * (1 - z * 0.75),
          [58 + 44 * (1 - z), 92 + 40 * (1 - z), 38 + 16 * (1 - z)], 1.35 - 0.35 * z);
      }
    }
  }
  // Leaves all over the top of something, so many to a square.
  private leaves(many: number, [dark, light]: Crown, [high, inset]: readonly [number, number]): void {
    const { by, it: { box: [x, y, w, h], dice } } = this;
    for (let i = 0; i < w * h * many * by.fine; i++) {
      const z = dice.next();
      by.dome([x + inset + (w - 2 * inset) * dice.next(), y + inset + (h - 2 * inset) * dice.next(),
        (0.08 + 0.05 * z) / Math.sqrt(by.fine)],
        ThingBrush.between(dark, light, z), high + 0.12 * z, high - 0.04);
    }
  }
  private hedge(): void {
    // One that is two squares thick is higher than whoever walks by it.
    const { box, box: [, , w, h] } = this.it, high = Math.min(w, h) < 2 ? 0.6 : 1.25;
    this.by.box(box, [34, 62, 32], high, 0.05, 0.16);
    this.leaves(20, [[38, 74, 34], [74, 122, 54]], [high, 0.14]);
  }
  private plant(): void {
    const { by, it: { box } } = this;
    by.box(box, [98, 90, 84], 0.3, 0.12, 0.1); by.box(box, [46, 36, 28], 0.31, 0.2, 0.06);
    this.leaves(14, [[40, 78, 38], [92, 138, 62]], [0.5, 0.2]);
  }
  private flowers(): void {
    const { by, it: { box: [x, y, w, h], dice } } = this, own = Math.floor(dice.next() * 4);
    for (let i = 0; i < w * h * 15 * by.fine; i++) {
      const at = [x + 0.08 + (w - 0.16) * dice.next(), y + 0.08 + (h - 0.16) * dice.next()] as const;
      by.round(...at, 0.09 / by.fine, [52, 96, 44], 0.14);
      if (dice.next() < 0.7) {
        const which = dice.next() < 0.82 ? own : Math.floor(dice.next() * 4);
        by.round(...at, 0.065 / by.fine, Grown.petals[which]!, 0.2);
      }
    }
  }
  private afloat(kind: 'lily' | 'koi'): void {
    const { by: { lies }, it: { box: [x, y], cx, cy, dice } } = this;
    if (kind === 'koi') {
      const at = dice.next() * 6.283, colour: Colour = dice.next() < 0.7 ? [236, 128, 62] : [238, 226, 210];
      for (let i = 0; i < 5; i++) {
        lies.round(cx + 0.09 * i * Math.cos(at), cy + 0.09 * i * Math.sin(at), 0.085 - 0.012 * i, { colour });
      }
      return;
    }
    for (let i = 0; i < 3; i++) {
      const at = [x + dice.between(0.2, 0.8), y + dice.between(0.2, 0.8)] as const;
      lies.round(...at, 0.17, { colour: [62, 112, 66] });
      if (dice.next() < 0.55) { lies.round(...at, 0.07, { colour: [244, 226, 232] }); }
    }
  }
  private rock(): void {
    const { by, it: { box: [, , w, h], cx, cy, dice, face } } = this, size = Math.min(w, h) * 0.46;
    const turn = dice.next(), ring = Array.from({ length: 8 }, () => dice.between(0.82, 1.12));
    for (let i = 0; i < 5; i++) {
      const z = i / 4, r = size * (1 - 0.6 * z);
      by.on.shape(ring.map((far, k) => {
        const at = turn + k * Math.PI / 4;
        return [cx - 0.06 * z + r * far * Math.cos(at), cy - 0.08 * z + r * far * Math.sin(at)] as const;
      }), { colour: ThingBrush.of3(face, 0.5 + 0.34 * z), high: (0.14 + 0.34 * z) * Math.max(1, size) });
    }
  }
  private fountain(): void {
    const { by, it: { box: [, , w], cx, cy, dice } } = this, r = w / 2 - 0.08;
    by.round(cx, cy, r, [196, 190, 176], 0.42); by.round(cx, cy, r * 0.84, [46, 98, 114], 0.3);
    for (let i = 0; i < 9 * w; i++) {
      const at = dice.next() * 6.283, far = r * dice.between(0.5, 0.8);
      by.round(cx + far * Math.cos(at), cy + far * Math.sin(at), 0.045, [180, 214, 220], 0.31);
    }
    by.round(cx, cy, r * 0.45, [204, 198, 184], 0.62); by.round(cx, cy, r * 0.34, [74, 134, 148], 0.6);
    by.dome([cx, cy, r * 0.13], [222, 234, 234], 1.1, 0.8);
  }
}
