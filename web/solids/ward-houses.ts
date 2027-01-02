import { GreatWardPlan, type WardHouse } from '../../src/topology/city/great-ward-plan';
import type { Rect } from '../../src/topology/city/squares';
import type { U } from './solid-types';
import type { Solids } from './solids';
import { WardRough } from './ward-rough';

// What is built in the great ward, in plain masses: the houses, of which some can be gone into; the market's hall and
// the stalls about it; and the towers, each with a head of its own by which one knows where one is.
export class WardHouses {
  private readonly rough: WardRough;
  constructor(private readonly of: Solids) { this.rough = new WardRough(of); }
  put(): void {
    for (const at of GreatWardPlan.lots()) { this.lot(at); }
    for (const house of GreatWardPlan.houses) { this.entered(house); }
    this.hall(); this.stalls(); this.towers();
  }
  private lot(at: Rect): void {
    const { of: { chance: r } } = this, [x, y, w, h] = at, least = Math.min(w, h), own = r.next();
    const look = { stuff: 'wall', shade: 0.85 + 0.75 * own, fine: 12 } as const;
    if (least < 3) { this.rough.box(at, [0, 2.8], { ...look, shade: 1 });
    this.rough.box(at, [2.8, 3], { stuff: 'slate', fine: 12, shade: 1.1 }); return; }
    const high = r.of(4.6, 9), inset: Rect = [x + 0.05, y + 0.05, w - 0.1, h - 0.1];
    this.rough.box(inset, [0, high], look);
    this.roof(inset, high, own < 0.5 ? 'slate' : 'clay');
    for (let z = 1.1; z < high - 1.4; z += 2.5) { this.windows(inset, z, 1.2); }
    this.rough.box([x + w * 0.35, y + h - 0.08, 1.1, 0.12], [0, 2], { stuff: 'wood', shade: 0.6, round: 0 });
  }
  // Two slopes to one ridge, along the longer way of it.
  private roof([x, y, w, h]: Rect, from: number, stuff: 'slate' | 'clay', steep = 0.42): void {
    const long = w >= h, tall = Math.min(w, h) * steep;
    this.of.piece({ at: [x + w / 2, y + h / 2, from + tall / 2], half: [(long ? h : w) / 2 + 0.35,
      (long ? w : h) / 2 + 0.3, tall / 2],
      ways: long ? [[0, 1, 0], [-1, 0, 0], [0, 0, 1]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]], stuff, taper: 0.96,
        round: 0, fine: 12,
      shade: stuff === 'clay' ? this.of.chance.of(0.7, 1) : this.of.chance.of(1, 1.5) });
  }
  private windows([x, y, w, h]: Rect, from: number, tall: number): void {
    const pane = { stuff: 'pane', round: 0, cast: false } as const, [a, b] = [Math.max(1, Math.floor(w / 3.2)),
      Math.max(1, Math.floor(h / 3.2))];
    for (let i = 0; i < a; i++) {
      for (const on of [y - 0.03, y + h - 0.03]) { this.rough.box([x + w * (i + 0.5) / a - 0.4, on, 0.8, 0.06],
        [from, from + tall], pane); }
    }
    for (let i = 0; i < b; i++) {
      for (const on of [x - 0.03, x + w - 0.03]) { this.rough.box([on, y + h * (i + 0.5) / b - 0.4, 0.06, 0.8],
        [from, from + tall], pane); }
    }
  }
  // Its walls stand about its floor, with the gap of its door, and its roof on those.
  private entered(house: WardHouse): void {
    const { at, door, along } = house, [x, y, w, h] = at, high = Math.min(w, h) > 14 ? 6.4 : 4.4;
    const sides: readonly (readonly [Rect, boolean])[] = [[[x + w - 1, y, 1, h], false], [[x, y + h - 1, w, 1], true],
      [[x, y, 1, h], false], [[x, y, w, 1], true]];
    for (const [i, [[a, b, c, d], level]] of sides.entries()) {
      if (i !== door) { this.wall([a, b, c, d], level, [0, high]); continue; }
      const parts: readonly Rect[] = level ? [[a, b, along, d], [a + along + 3, b, c - along - 3, d]] : [[a, b, c,
        along], [a, b + along + 3, c, d - along - 3]];
      for (const p of parts) { this.wall(p, level, [0, high]); }
      this.wall(level ? [a + along, b, 3, d] : [a, b + along, c, 3], level, [2.5, high]);
    }
    this.rough.box([x + 0.9, y + 0.9, w - 1.8, h - 1.8], [-0.1, 0.04], { stuff: 'wood', shade: 1, round: 0,
      cast: false });
    this.roof([x + 0.2, y + 0.2, w - 0.4, h - 0.4], high, 'clay', 0.36);
    this.furnished(GreatWardPlan.within(house));
    const [p, q, r, s] = GreatWardPlan.doorway(house), sign = [[1.6, 1], [1, 1.4], [-1.6, 1], [1, -1.4]][door]!;
    this.rough.box([p + r / 2 + sign[0]! - 0.5, q + s / 2 + sign[1]!, 1, 0.1], [2.7, 3.4], { stuff: 'wood',
      shade: 1.6 });
  }
  // Half a square thick, and so much longer at both ends that it meets the next.
  private wall([x, y, w, h]: Rect, level: boolean, z: U): void {
    const [a, b] = level ? [0, 0.25] : [0.25, 0];
    this.rough.box([x + a, y + b, w - 2 * a, h - 2 * b], z, { stuff: 'wall', shade: 1.35, fine: 8 });
  }
  // Against its north wall, where nobody walks into them: shelves, and a hearth.
  private furnished([x, y, w]: Rect): void {
    this.rough.box([x - 0.1, y - 0.2, 1.8, 0.35], [0, 2], { stuff: 'wood', shade: 0.8 });
    this.rough.box([x + w / 2 - 0.9, y - 0.3, 1.8, 0.45], [0, 1.7], { stuff: 'wall', shade: 0.6 });
    this.of.piece({ at: [x + w / 2, y + 0.16, 0.35], half: [0.45, 0.03, 0.3], stuff: 'flame', round: 0, cast: false });
  }
  private hall(): void {
    const { hall: [x, y, w, h], pillars } = GreatWardPlan, look = { stuff: 'wall', shade: 1.3 } as const;
    const half = [(w - 5) / 2, (h - 5) / 2] as const;
    for (const [a, c] of [[x, half[0]], [x + w - half[0], half[0]]] as const) {
      for (const b of [y, y + h - 1]) { this.rough.box([a + 0.1, b + 0.2, c - 0.2, 0.6], [0, 4.6], look); }
    }
    for (const [b, d] of [[y, half[1]], [y + h - half[1], half[1]]] as const) {
      for (const a of [x, x + w - 1]) { this.rough.box([a + 0.2, b + 0.1, 0.6, d - 0.2], [0, 4.6], look); }
    }
    for (const at of [[x, y + 0.2, w, 0.6], [x, y + h - 0.8, w, 0.6], [x + 0.2, y, 0.6, h], [x + w - 0.8, y, 0.6,
      h]] as const) { this.rough.box(at, [3.6, 5.2], look); }
    for (const [a, b] of pillars) { this.rough.box([a + 0.1, b + 0.1, 0.8, 0.8], [0, 6.4], { stuff: 'wood',
      shade: 1.1 }); }
    this.roof([x, y, w, h], 5.2, 'slate', 0.3);
    this.rough.box([x + w / 2 - 1.5, y + h / 2 - 1.5, 3, 3], [11, 15], look);
    this.roof([x + w / 2 - 1.6, y + h / 2 - 1.6, 3.2, 3.2], 15, 'slate', 0.9);
  }
  private stalls(): void {
    const { chance: r } = this.of;
    for (const [x, y, w, h] of GreatWardPlan.stalls) {
      this.rough.box([x + 0.2, y + h * 0.45, w - 0.4, h * 0.4], [0, 0.85], { stuff: 'wood', shade: 1.2 });
      for (let i = 0; i < 5; i++) {
        const at = [x + r.of(0.5, w - 0.9), y + h * 0.5, r.of(0.3, 0.5), 0.4] as const;
        this.rough.box(at, [0.85, 0.85 + r.of(0.15, 0.4)], { stuff: r.next() < 0.5 ? 'sack' : 'clay', round: 0.1,
          fine: 1 });
      }
      for (const a of [x + 0.1, x + w - 0.2]) { for (const b of [y + 0.05, y + h - 0.15]) { this.rough.box([a, b, 0.1,
        0.1], [0, 2.4], { stuff: 'wood' }); } }
      this.of.piece({ at: [x + w / 2, y + h / 2, 2.55], half: [w / 2 + 0.2, h / 2 + 0.25, 0.04], ways: [[1, 0, 0],
        [0, 0.97, -0.24], [0, 0.24, 0.97]],
        stuff: 'cloth', shade: r.of(0.7, 1.7), round: 0.02 });
    }
    for (const [x, y] of GreatWardPlan.wells) {
      this.of.turned([x, y, 0], [[1.3, 0], [1.3, 0.8], [1, 0.85], [1, 0.2], [0, 0.2]], 'wall',
        { sides: 16, shade: 1.4 });
    }
  }
  private towers(): void {
    const { of } = this, { highs, towers } = GreatWardPlan;
    for (const [name, at] of Object.entries(towers)) {
      const [x, y, w, h] = at, high = highs[name]!, [cx, cy] = [x + w / 2, y + h / 2], look = { stuff: 'wall',
        fine: 8 } as const;
      this.rough.box(at, [0, high], { ...look, shade: name === 'dust' ? 0.55 : name === 'salt' ? 1.9 : 1.25 });
      for (const z of [high * 0.45, high]) { this.rough.box([x - 0.35, y - 0.35, w + 0.7, h + 0.7], [z, z + 0.45],
        { ...look, shade: 1.5 }); }
      for (let z = 4; z < high - 2; z += 5) { this.windows(at, z, 2); }
      if (name === 'lamps') {
        for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]] as const) { of.beam([cx + a, cy + b, high],
          [cx + a, cy + b, high + 3.4], [0.6, 0.6], look); }
        of.turned([cx, cy, high + 0.4], [[1, 0], [1.3, 0.8], [0.9, 1.9], [0, 2.6]], 'flame',
          { sides: 12, cast: false });
        this.roof([x, y, w, h], high + 3.4, 'slate', 0.5);
      } else if (name === 'bells') {
        for (const a of [-3.4, 0, 3.4]) { for (const b of [-3.4, 3.4]) { of.beam([cx + a, cy + b, high],
          [cx + a, cy + b, high + 4], [0.9, 0.9], look); } }
        of.turned([cx, cy, high + 1.2], [[1.5, 0], [1.1, 0.5], [0.9, 1.7], [0, 2.1]], 'gold', { sides: 14 });
        of.piece({ at: [cx, cy, high + 8], half: [w / 2 + 0.3, h / 2 + 0.3, 4], stuff: 'slate', taper: 0.97,
          fine: 12 });
      } else if (name === 'coin') {
        of.turned([cx, cy, high], [[4.4, 0], [4.4, 1], [3.9, 2.8], [2.4, 4.4], [0.4, 5.2], [0.3, 6.4], [0, 6.4]],
          'gold', { sides: 20 });
      } else if (name === 'law') {
        for (let i = 0; i < 4; i++) { for (const s of [y, y + h - 1]) { this.rough.box([x + i * 2.5, s, 1.4, 1],
          [high + 0.4, high + 1.8], { ...look, shade: 1.3 }); } }
        for (const s of [x, x + w - 1]) { this.rough.box([s, y + 3, 1, 3], [high + 0.4, high + 1.8],
          { ...look, shade: 1.3 }); }
      } else if (name === 'salt') {
        of.turned([cx, cy, high], [[4.2, 0], [3, 3], [1.2, 6.4], [0, 9]], 'salt', { sides: 16 });
      }
    }
  }
}
