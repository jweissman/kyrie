import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { ThingBrush, type Placed } from './thing-brush';

// What a whole building is about: a seat, a likeness, a bell, a stone set up; and what stands of itself in a strange
// land.
export class Sights {
  // Whether it is one of these, and drawn.
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    return this.made(kind, it, by) || this.found(kind, it, by);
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
    // Each stone is a piece of the ring, on a bed of mortar that is seen in the joints alone, and those as thin as one
    // can lay them.
    by.on.shape([...this.ring([cx, cy], [r - 0.25, r - 0.25], [0, 1], 144),
      ...this.ring([cx, cy], [r - 0.79, r - 0.79], [1, 0], 144)], { colour: of3(face, 0.5), high: 0.19 });
    const joint = 0.022 / (2 * Math.PI * r);
    for (let i = 0; i < n; i++) {
      const ends = [i / n + joint, (i + 1) / n - joint] as const, back = [ends[1], ends[0]] as const;
      const tone = dice.between(0.93, 1.1);
      for (const [far, near, by3, high] of [[0.24, 0.8, 0.9, 0.2], [0.32, 0.72, 1.08, 0.24]] as const) {
        by.on.shape([...this.ring([cx, cy], [r - far, r - far], ends, 12),
          ...this.ring([cx, cy], [r - near, r - near], back, 12)],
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
    const { box, cx, cy, face, dice } = it, { of3 } = ThingBrush, [, , w, h] = box;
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
