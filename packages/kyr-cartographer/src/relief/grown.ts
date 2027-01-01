import type { Point } from '../plan-types';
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
    if (kind === 'koi') { this.carp(c, s); return; }
    for (const k of [-0.23, 0.16]) {
      const x = cx + c * k, y = cy + s * k, r = k < 0 ? 0.19 : 0.28;
      const leaf = Array.from({ length: 19 }, (_, i): Point => [x + r * Math.cos(a + i * 0.32),
        y + r * Math.sin(a + i * 0.32)]);
      lies.shape([[x, y], ...leaf], { colour: k < 0 ? [55, 109, 76] : [81, 139, 74] });
      lies.line(leaf.slice(8, 15), 0.024, { colour: [157, 188, 91] });
      if (k < 0) { continue; }
      for (let i = 1; i < 19; i += 3) { lies.line([[x, y], leaf[i]!], 0.012, { colour: [112, 159, 74] }); }
      for (let i = 0; i < 14; i++) {
        const t = i * Math.PI / 7, u = Math.cos(t), v = Math.sin(t), l = i % 2 ? 0.14 : 0.18;
        lies.shape([[x, y], [x + u * 0.08 - v * 0.045, y + v * 0.08 + u * 0.045],
          [x + u * l, y + v * l], [x + u * 0.08 + v * 0.045, y + v * 0.08 - u * 0.045]],
        { colour: i % 2 ? [255, 243, 220] : [243, 171, 180] });
      }
      lies.round(x, y, 0.049, { colour: [244, 178, 48] });
    }
  }
  // The back bends into a narrow tail. The two fins and the fork are pale against dark water.
  private fin([c, s, turn]: [number, number, number], x: number, y: number): Point {
    return [this.it.cx + (c * x - s * y * turn) / 100, this.it.cy + (s * x + c * y * turn) / 100];
  }
  private carp(c: number, s: number): void {
    const { by: { lies }, it: { dice } } = this;
    const pearl: Colour = [250, 234, 200], red: Colour = [229, 77, 26], fin: Colour = [224, 187, 130];
    const pose: [number, number, number] = [c, s, dice.next() < 0.5 ? 1 : -1];
    lies.shape([[22, 3], [40, 4], [34, 12], [36, 24], [23, 10]].map(([x, y]) =>
      this.fin(pose, x!, y!)), { colour: fin });
    for (const side of [-1, 1]) {
      lies.shape([[-23, 7], [-15, 20], [-7, 21], [-10, 7]].map(([x, y]) =>
        this.fin(pose, x!, y! * side)), { colour: fin });
    }
    lies.shape([[-39, 0], [-34, -8], [-20, -13], [-6, -13], [10, -8], [26, 5], [24, 11], [9, 6],
      [-15, 13], [-28, 11], [-36, 6]].map(([x, y]) => this.fin(pose, x!, y!)), { colour: pearl });
    for (const [x, y, r] of [[-26, 0, 8.3], [-6, -4, 9], [1, 2, 5.9]] as const) {
      lies.round(...this.fin(pose, x, y), r / 100, { colour: red });
    }
    lies.line([this.fin(pose, 11, 0), this.fin(pose, 20, 4)], 0.07, { colour: red });
    for (const side of [-1, 1]) { lies.round(...this.fin(pose, -31, 7 * side), 0.019, { colour: [47, 32, 30] }); }
  }
}
