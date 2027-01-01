import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { ThingBrush, type Placed } from './thing-brush';

// What a whole building is about: a seat, a likeness, a bell, a stone set up; and what stands of itself in a strange
// land.
export class Sights {
  private static readonly gold: Colour = [204, 160, 76];
  private static readonly pale: Colour = [176, 168, 152];
  // Whether it is one of these, and drawn.
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    return this.set(kind, it, by) || this.made(kind, it, by) || this.found(kind, it, by);
  }
  private static set(kind: StructureThing, { box, cx, cy, face }: Placed, by: ThingBrush): boolean {
    const [, , w, h] = box, { gold, pale } = this, { of3 } = ThingBrush;
    switch (kind) {
      case 'greatthrone':
        by.box(box, of3(face, 1.08), 0.16, 0.02, 0.06); by.box(box, of3(face, 1.16), 0.3, 0.35, 0.06);
        by.box([cx - 0.7, cy - 0.8, 1.4, 0.34], [226, 184, 92], 1.4, 0, 0.05);
        by.box([cx - 0.6, cy - 0.46, 1.2, 1.1], gold, 0.7, 0, 0.08);
        by.box([cx - 0.42, cy - 0.4, 0.84, 0.9], [132, 38, 46], 0.62, 0, 0.06);
        return true;
      case 'idol':
        by.box(box, of3(face, 0.9), 0.4, 0.05, 0.04); by.box(box, face, 1, [w * 0.16, h * 0.2, w * 0.16, h * 0.2], 0.1);
        by.dome([cx, cy - 0.05, 0.3 * w], of3(face, 1.15), 1.62, 1.2);
        for (const q of [-0.11, 0.11]) { by.glow(cx + q * w, cy + 0.12 * w, 0.05 * w, [255, 210, 120], 1.6); }
        by.light(cx, cy + 0.5, 0.45, 4);
        return true;
      // One great figure, seated, its hands open.
      case 'figure':
        by.box(box, of3(pale, 0.85), 0.32, 0.03, 0.1); by.dome([cx, cy + 0.12 * h, w * 0.4], of3(pale, 0.86), 0.9, 0.6);
        by.dome([cx, cy, w * 0.27], pale, 1.2, 0.95); by.dome([cx, cy - 0.08 * h, w * 0.13], of3(pale, 1.2), 1.5, 1.3);
        for (const q of [-0.26, 0.26]) { by.dome([cx + q * w, cy + 0.24 * h, w * 0.07], of3(pale, 1.12), 0.95, 0.85); }
        return true;
      case 'obelisk':
        by.box(box, of3(face, 0.86), 0.3, 0.06, 0.02); by.box(box, of3(face, 0.98), 1.1, 0.28, 0.02);
        by.box(box, [226, 190, 110], 1.3, 0.4, 0.02);
        return true;
      default: return false;
    }
  }
  // The rim of a round pool, of cut blocks on a low step; and of the floor sunk within it, the side that is seen.
  private static basin({ box: [, , w], cx, cy, face, dice }: Placed, by: ThingBrush): void {
    const { of3 } = ThingBrush;
    const r = w / 2 - 0.05, n = Math.max(12, Math.round(r * 4));
    const sunk = this.ring([cx, cy], [r - 0.8, r - 0.8], [0.5, 1]);
    by.lies.shape([...sunk, ...sunk.slice().reverse().map(([a, b]) => [a, b + 0.34] as const)],
      { colour: of3(face, 0.4) });
    by.on.shape([...this.ring([cx, cy], [r, r], [0, 1]), ...this.ring([cx, cy], [r - 0.5, r - 0.5], [1, 0])],
      { colour: of3(face, 0.84), high: 0.1 });
    for (let i = 0; i < n; i++) {
      const ends = [(i + 0.03) / n, (i + 0.97) / n] as const, back = [ends[1], ends[0]] as const;
      const tone = dice.between(0.93, 1.1);
      for (const [far, near, by3, high] of [[0.24, 0.8, 0.9, 0.2], [0.32, 0.72, 1.08, 0.24]] as const) {
        by.on.shape([...this.ring([cx, cy], [r - far, r - far], ends, 5),
          ...this.ring([cx, cy], [r - near, r - near], back, 5)],
          { colour: of3(face, tone * by3), high });
      }
    }
  }
  // Points along a ring, from one part of its whole turn to another.
  private static ring([x, y]: readonly [number, number], [a, b]: readonly [number, number],
    [from, to]: readonly [number, number], n = 72): (readonly [number, number])[] {
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = (from + (to - from) * i / n) * 2 * Math.PI;
      return [x + a * Math.cos(t), y + b * Math.sin(t)] as const;
    });
  }
  private static made(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const { box, cx, cy, face, dice } = it, { of3 } = ThingBrush, [x, y, w, h] = box;
    switch (kind) {
      // A broad bowl of iron on a step, heaped with coals: what a great room is lit by.
      case 'greatfire': {
        const r = Math.min(w, h) / 2;
        by.round(cx, cy, r - 0.06, of3(face, 0.86), 0.16); by.round(cx, cy, r - 0.3, of3(face, 1.04), 0.3);
        by.round(cx, cy, r - 0.42, [62, 60, 62], 0.72); by.round(cx, cy, r - 0.54, [36, 30, 28], 0.68);
        for (let i = 0; i < 7 * w * w; i++) {
          const far = (r - 0.66) * Math.sqrt(dice.next()), at = dice.next() * 6.283, hot = dice.next();
          by.glow(cx + far * Math.cos(at), cy + far * Math.sin(at), 0.1 + 0.08 * dice.next(),
            [190 + 65 * hot, 70 + 120 * hot, 26 + 70 * hot], 0.72 + 0.3 * (1 - far / r));
        }
        by.burns([cx, cy], [1.25, 4.5 + 3 * w], { wide: r - 0.52, high: 0.8 });
        return true;
      }
      case 'basin': this.basin(it, by); return true;
      case 'bell':
        by.round(cx, cy, w / 2 - 0.1, [96, 70, 48], 0.3);
        for (let i = 0; i < 6; i++) {
          const z = i / 5;
          by.round(cx, cy, (w / 2 - 0.35) * (1 - 0.55 * z), [116 + 90 * z, 84 + 66 * z, 44 + 40 * z], 0.6 + 0.8 * z);
        }
        return true;
      case 'orrery': {
        const r = w / 2 - 0.1;
        by.round(cx, cy, r, [52, 46, 62], 0.2);
        for (const q of [1, 0.72, 0.44]) {
          for (let i = 0; i < 40; i++) { by.round(cx + r * q * Math.cos(i * 0.157), cy + r * q * Math.sin(i * 0.157),
            0.05, [176, 142, 82], 0.5); }
          const at = dice.next() * 6.283;
          by.dome([cx + r * q * Math.cos(at), cy + r * q * Math.sin(at), 0.16], [206, 186, 150], 0.74, 0.56);
        }
        by.glow(cx, cy, 0.24, [255, 226, 150], 0.9); by.light(cx, cy, 0.7, 5);
        return true;
      }
      // The drums of a pillar that has come down.
      case 'fallen':
        for (let i = 0; i < 3; i++) {
          const at = w >= h ? [x + i * w / 3 + 0.05, y + 0.12 + 0.08 * dice.next(), w / 3 - 0.1, h * 0.62] as const
            : [x + 0.12 + 0.08 * dice.next(), y + i * h / 3 + 0.05, w * 0.62, h / 3 - 0.1] as const;
          by.box(at, of3(face, dice.between(0.9, 1.1)), 0.46, 0, 0.1);
        }
        return true;
      default: return false;
    }
  }
  private static found(kind: StructureThing, { box: [, , w], cx, cy, dice }: Placed, by: ThingBrush): boolean {
    if (kind === 'crystal') {
      const tones: Colour[] = [[120, 232, 160], [84, 190, 130], [176, 250, 200]];
      for (let i = 0; i < 6; i++) {
        const at = i * 1.05 + dice.next(), far = 0.06 + 0.26 * dice.next(), high = dice.between(0.45, 0.9);
        by.on.shape([0, 1, 2].map(k => [cx + far * Math.cos(at) + 0.17 * Math.cos(at + k * 2.1),
          cy + far * Math.sin(at) + 0.17 * Math.sin(at + k * 2.1)] as const), { colour: tones[i % 3]!, high });
      }
      by.glow(cx, cy, 0.06, [200, 255, 220], 0.95); by.light(cx, cy, 1, 6);
      return true;
    }
    if (kind !== 'iceform') { return false; }
    for (let i = 0; i < 6; i++) {
      const z = i / 5, high = (0.2 + 1.15 * z) * (1 + 0.2 * (w - 1));
      by.dome([cx + dice.either(0.05), cy, 0.46 * w * (1 - 0.76 * z)], [120 + 100 * z, 160 + 70 * z, 190 + 55 * z],
        high, high - 0.12);
    }
    return true;
  }
}
