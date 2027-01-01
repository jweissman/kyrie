import type { Colour } from './brush';
import { Garden } from './garden';
import type { StructureThing } from '../structure-types';
import { Trees } from './trees';
import { ThingBrush, type Placed } from './thing-brush';

// What grows in a garden or stands on the land, and what a garden is laid out about.
export class Grown {
  private constructor(private readonly by: ThingBrush, private readonly it: Placed) {}
  static isTree(kind: StructureThing): kind is 'tree' | 'oldtree' | 'blossom' | 'willow' | 'cypress' | 'fir' | 'palm' {
    return kind === 'tree' || kind === 'oldtree' || kind === 'blossom' || kind === 'willow'
      || kind === 'cypress' || kind === 'fir' || kind === 'palm';
  }
  // Whether it is one of these, and drawn.
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const grown = new Grown(by, it);
    if (this.isTree(kind)) {
      if (kind === 'blossom') { grown.fallen(it.box[2] * 0.48); }
      new Trees(it, by).paint(kind);
      return true;
    }
    switch (kind) {
      case 'hedge': case 'plant': case 'flowers': new Garden(it, by).paint(kind); return true;
      case 'lily': case 'koi': grown.afloat(kind); return true;
      case 'rock': grown.rock(); return true;
      default: return false;
    }
  }
  private fallen(wide: number): void {
    const { by, it: { cx, cy, dice } } = this;
    for (let i = 0; i < 26 * wide * by.fine; i++) {
      const at = dice.next() * 6.283, far = wide * dice.between(0.3, 1.05);
      by.lies.round(cx + far * Math.cos(at), cy + far * Math.sin(at), 0.032, { colour: [237, 171, 193], dark: 0.68 });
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
}
