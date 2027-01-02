import { WendingLaid } from '../../src/topology/village/wending-laid';
import { WendingPlan } from '../../src/topology/village/wending-plan';
import type { Leafage } from './leafage';
import { SquaredBody } from './solid-body';
import type { U, V } from './solid-types';
import { Ways } from './solid-ways';
import type { Solids } from './solids';
import { WendingGround } from './wending-ground';

// What grows at Wending Cross: trees with their trunks, hedges that are leaves on every side, gardens, and the country
// about it all, whose trees and hedgerows are the same with less of them.
export class WendingGrown {
  constructor(private readonly of: Solids, private readonly leaves: Leafage) {}
  put(): void {
    for (const [x, y, size] of WendingPlan.trees) { this.tree(x, y, size, 24); }
    for (const hedge of WendingPlan.hedges) {
      for (const [i, to] of hedge.slice(1).entries()) { this.hedge(hedge[i]!, to, 9); }
    }
    this.gardens(); this.grass(); this.country();
  }
  private tree(x: number, y: number, size: number, many: number): void {
    const { of, leaves, leaves: { chance: r } } = this, z = WendingGround.high(x, y), tall = 4.6 * size,
      hue = r.of(0.25, 0.6),
      lean: U = [r.of(-0.3, 0.3), r.of(-0.3, 0.3)], top: V = [x + lean[0], y + lean[1], z + tall * 0.62];
    of.tube({ along: [[x, y, z - 0.3], [x + lean[0] * 0.3, y + lean[1] * 0.3, z + tall * 0.3], top],
      thick: [0.34 * size, 0.22 * size, 0.1 * size],
      sides: many > 12 ? 9 : 5, stuff: 'bark' });
    for (let i = 0; i < (many > 12 ? 4 : 0); i++) {
      const turn = i * 1.7 + hue * 9;
      of.tube({ along: [[x + lean[0] * 0.3, y + lean[1] * 0.3, z + tall * (0.32 + i * 0.05)],
        [x + Math.cos(turn) * size, y + Math.sin(turn) * size, z + tall * 0.66]],
        thick: [0.12 * size, 0.05 * size], sides: 6, stuff: 'bark' });
    }
    for (let i = 0; i < many; i++) {
      const h = 1 - 2 * (i + 0.5) / many, out = Math.sqrt(1 - h * h), turn = i * 2.4, wide = 1.75 * size;
      leaves.put({ kind: i % 3 ? 'mass' : 'ragged', at: [top[0] + Math.cos(turn) * out * wide, top[1] + Math.sin(turn) * out * wide, top[2] + tall * 0.12 + h * 1.35 * size],
        size: (many > 12 ? 1.05 : 1.5) * size * r.of(0.85, 1.15), turn: r.of(0, 6.28), hue: hue + r.of(-0.08, 0.08),
          free: 0.5, shade: 0.62 + 0.3 * (h + 1) / 2 + r.of(0, 0.1) });
    }
    of.bodies.push(new SquaredBody([top[0], top[1], top[2] + tall * 0.1], [1.2 * size, 1.2 * size, 1.1 * size],
      Ways.plain));
  }
  // Its middle is dark and solid, and there are leaves over all of that.
  private hedge([a, b]: U, [c, d]: U, each: number): void {
    const { of, leaves, leaves: { chance: r } } = this, long = Math.hypot(c - a, d - b), [p, q] = [(c - a) / long,
      (d - b) / long], parts = Math.ceil(long / 2.5);
    for (let i = 0; i < parts; i++) {
      const at = (i + 0.5) / parts * long, [x, y] = [a + p * at, b + q * at], z = WendingGround.high(x, y);
      of.piece({ at: [x, y, z + 0.55], half: [long / parts / 2 + 0.05, 0.42, 0.62], ways: [[p, q, 0], [-q, p, 0], [0, 0, 1]], stuff: 'leaf', shade: 0.55,
        round: 0.2, rough: 0.12, fine: 0.9 });
    }
    for (let i = 0; i < long * each; i++) {
      const at = r.of(0, long), turn = r.of(0, Math.PI), out = Math.cos(turn), up = Math.sin(turn) ** 0.6,
        [x, y] = [a + p * at - q * out * 0.52, b + q * at + p * out * 0.52];
      leaves.put({ kind: i % 2 ? 'mass' : 'ragged', at: [x, y, WendingGround.high(x, y) + 0.25 + up * r.of(0.75, 1.15)], size: r.of(0.34, 0.5), turn: r.of(0, 6.28), hue: r.of(0.25, 0.55),
        free: 0.3, shade: 0.5 + 0.4 * up });
    }
  }
  // Strips of beans and cabbages behind the shop, down to the water, and a bed by each cottage.
  private gardens(): void {
    const { of, leaves, leaves: { chance: r } } = this;
    for (const [x, y, w, h] of [[37, 60, 12, 1.6], [36, 62.3, 12, 1.6], [35.5, 64.6, 11, 1.6], [53, 72, 4, 4],
      [60, 69.2, 5, 1], [20, 70, 3, 5], [41, 73, 2, 4]] as const) {
      of.piece({ at: [x + w / 2, y + h / 2, 0.02], half: [w / 2, h / 2, 0.1], stuff: 'dirt', round: 0.08, rough: 0.05, fine: 1 });
      for (let a = x + 0.4; a < x + w; a += 0.75) {
        for (let b = y + 0.4; b < y + h; b += 0.7) {
          leaves.put({ kind: Math.floor(y) % 2 ? 'fern' : 'mass', at: [a + r.of(-0.08, 0.08), b, 0.26], size: r.of(0.24, 0.36), turn: r.of(-0.2, 0.2), hue: r.of(0.2, 0.7), free: 0.4, shade: r.of(0.75, 1) });
        }
      }
    }
  }
  private grass(): void {
    const { leaves, leaves: { chance: r } } = this;
    for (let i = 0; i < 2600; i++) {
      const [x, y] = [r.of(0, 100), r.of(0, 80)], bank = WendingPlan.bank(x, y);
      if (bank < 0 || Object.values(WendingPlan.houses).some(({ at }) => WendingPlan.in(at, x, y, 0.2))
        || [...WendingPlan.roads, ...WendingPlan.lanes].some(l => WendingPlan.off(l.along, x, y) < l.half)
        || WendingPlan.in([88, 33, 10, 24], x, y)
        || WendingLaid.ground.some(({ at }) => WendingPlan.in(at, x, y, 0.1))) { continue; }
      const reeds = bank < 0.9;
      leaves.put({ kind: i % 23 || reeds ? 'tuft' : 'flowers', at: [x, y, WendingGround.high(x, y) + 0.1], size: r.of(0.22, 0.34) * (reeds ? 1.7 : 1), turn: r.of(-0.15, 0.15), hue: r.of(0.3, 0.75), shade: r.of(0.75, 1.05) });
    }
  }
  private country(): void {
    const { chance: r } = this.leaves, { past } = WendingGround, [wide, tall] = WendingPlan.size;
    for (let i = 0; i < 150; i++) {
      const [x, y] = [r.of(-past + 1, wide + past - 1), r.of(-past + 1, tall + past - 1)], out = Math.max(-x, x - wide,
        -y, y - tall);
      if (out < 2 || WendingPlan.bank(x, y) < 1.5 || WendingPlan.roads.some(l => WendingPlan.off(l.along, x, y) < 3.5)
        || (x > 70 && y < 20)) { continue; }
      this.tree(x, y, r.of(1, 1.7), 9);
    }
    for (const [a, b] of [[[-22, 46], [-1, 42.8]], [[-22, 52.5], [-1, 49.2]], [[101, 65.4], [122, 63.4]],
      [[-8, 12], [0, 9.5]], [[-12, 18], [-10, 40]], [[2, 84], [26, 88]], [[40, 86], [72, 83]],
      [[60, -6], [72, -16]], [[10, -8], [34, -6]], [[106, 30], [110, 56]]] as const) { this.hedge(a, b, 4); }
  }
}
