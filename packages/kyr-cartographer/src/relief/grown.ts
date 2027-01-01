import type { Colour } from './brush';
import { Outcrops } from './outcrops';
import { WildPlants } from './wild-plants';
import { Garden } from './garden';
import type { StructureThing } from '../structure-types';
import { Trees } from './trees';
import type { ThingBrush, Placed } from './thing-brush';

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
      case 'tor': case 'hoodoo': case 'serac': case 'basalt': case 'tidepool': case 'flowstone':
        new Outcrops(it, by).paint(kind); return true;
      case 'heather': case 'bracken': case 'fireweed': case 'bulrush': case 'iris': case 'bamboo':
      case 'glowcaps': case 'pricklypear': new WildPlants(it, by).paint(kind); return true;
      case 'hedge': case 'plant': case 'flowers': new Garden(it, by).paint(kind); return true;
      case 'lily': case 'koi': grown.afloat(kind); return true;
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
    const { by: { lies }, it: { cx, cy, dice } } = this;
    const a = dice.next() * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    if (kind === 'koi') {
      const colour: Colour = [231, 105, 44], white: Colour = [240, 224, 188];
      for (const side of [-1, 1]) {
        lies.shape([[cx + c * 0.14, cy + s * 0.14], [cx + c * 0.4 - s * side * 0.16,
          cy + s * 0.4 + c * side * 0.16], [cx + c * 0.32, cy + s * 0.32]], { colour });
        lies.round(cx - s * side * 0.12, cy + c * side * 0.12, 0.06, { colour: white });
      }
      for (let i = 4; i >= -3; i--) {
        lies.round(cx + 0.06 * i * c, cy + 0.06 * i * s, 0.126 - 0.016 * Math.abs(i),
          { colour: i === -1 || i === 2 ? white : colour });
      }
      lies.round(cx - c * 0.2 - s * 0.04, cy - s * 0.2 + c * 0.04, 0.027, { colour: [47, 32, 30] });
      return;
    }
    for (const k of [-0.23, 0.16]) {
      const x = cx + c * k, y = cy + s * k, r = k < 0 ? 0.19 : 0.28;
      const pad = Array.from({ length: 15 }, (_, i) => [x + r * Math.cos(a + i * 0.4),
        y + r * Math.sin(a + i * 0.4)] as const);
      lies.shape([[x, y], ...pad], { colour: k < 0 ? [65, 108, 66] : [87, 141, 75] });
      if (k < 0) { continue; }
      for (let i = 0; i < 6; i++) {
        lies.round(x + 0.1 * Math.cos(i * 1.05), y + 0.1 * Math.sin(i * 1.05), 0.067, { colour: [252, 215, 217] });
      }
      lies.round(x, y, 0.062, { colour: [244, 184, 60] });
    }
  }
}
