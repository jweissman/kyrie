import { LooseMade, PlanSolids } from 'kyr-cartographer';
import { WendingLaid } from '../../src/topology/village/wending-laid';
import { WendingPlan, type House } from '../../src/topology/village/wending-plan';
import { Cottage, type Build } from './cottage';
import { Masonry } from './masonry';
import type { Finish, Room, U, V } from './solid-types';
import { SolidThings } from './solid-things';
import type { Solids } from './solids';

const wood = { stuff: 'wood', round: 0.02 } as const, stone = { stuff: 'wall', round: 0.05, rough: 0.03, fine: 2 } as const;

// What stands at Wending Cross: its houses and what is in them; the things on the green; and the low walls.
export class WendingThings {
  private static readonly builds: Readonly<Record<keyof typeof WendingPlan.houses, Build>> = {
    sheaf: { walls: 'salt', shade: 0.72, framed: true, roof: 'thatch', steep: 0.78, stack: [76.5, 34.5], shutters: 1 },
    stable: { walls: 'wood', shade: 0.95, roof: 'thatch' }, chapel: { walls: 'salt', shade: 0.85, roof: 'slate', steep: 1.1 },
    shop: { walls: 'wall', shade: 1.2, roof: 'thatch', stack: [45.5, 57.5], shutters: 0.8 },
    mill: { walls: 'wall', shade: 1.05, roof: 'slate' }, cottage_1: { walls: 'salt', shade: 0.62, roof: 'thatch', stack: [65.6, 65] },
    cottage_2: { walls: 'wall', shade: 1.15, roof: 'thatch', stack: [59.4, 74] }, cottage_3: { walls: 'salt', shade: 0.68, roof: 'thatch', stack: [50.6, 75] },
    cottage_4: { walls: 'wall', shade: 1.2, roof: 'thatch', stack: [34.4, 75.5] }, cottage_5: { walls: 'salt', shade: 0.6, roof: 'thatch', stack: [15.5, 74.6] } };
  static rooms(): Room[] {
    return Object.entries<House>(WendingPlan.houses).filter(([, { shut }]) => !shut).map(([name, { at, floors }]) => {
      const { stack } = this.builds[name as keyof typeof WendingPlan.houses];
      return { at, high: floors * WendingPlan.up, ...stack && { hearth: [stack[0], stack[1] + 1, 0.8] as const } };
    });
  }
  constructor(private readonly of: Solids) {}
  put(): void {
    for (const [name, build] of Object.entries(WendingThings.builds)) {
      new Cottage(this.of, WendingPlan.houses[name as keyof typeof WendingPlan.houses], build).put();
    }
    this.walls(); this.laid(); this.hung(); this.wagon(); this.cote(); this.wheel();
  }
  private box(at: V, half: V, look: Finish): void { this.of.piece({ at, half, ...look }); }
  private walls(): void {
    const { of, of: { chance: r } } = this, masonry = new Masonry(of);
    for (const [a, b, c, d] of WendingPlan.walls) {
      const level = c > a, side = level ? b + 0.5 : a + 0.5;
      for (const [z, half] of [[0.2, 0.3], [0.62, 0.24]] as const) {
        masonry.row(level ? a : b, level ? c : d, [0.7, 1.2], (p, q) => {
          const mid = (p + q) / 2, long = (q - p) / 2 - 0.012;
          this.box([level ? mid : side, level ? side : mid, z], [level ? long : half, level ? half : long, 0.215],
            { ...stone, shade: r.of(0.85, 1.15) });
        });
      }
      this.box([level ? (a + c) / 2 : side, level ? side : (b + d) / 2, 0.9], [level ? (c - a) / 2 : 0.3, level ? 0.3
        : (d - b) / 2, 0.07], { ...stone, shade: 1.15, fine: 2 });
    }
    // The lychgate, under its own small roof.
    for (const x of [59.9, 62.1]) { for (const y of [29.2, 29.8]) { of.beam([x, y, 0], [x, y, 2.3], [0.2, 0.2], wood);
      } }
    for (const s of [-1, 1]) { of.beam([61 + s * 0.95, 28.3, 2.72], [61 + s * 0.95, 30.7, 2.72], [1, 0.14], { ...wood, stuff: 'slate' }); of.piece({ at: [61 + s * 0.72, 29.5, 2.72], half: [1, 1.2, 0.06],
      ways: [[0.8, 0, -s * 0.6], [0, 1, 0], [s * 0.6, 0, 0.8]], stuff: 'slate', shade: 1.2, round: 0.02 }); }
  }
  // Tall, red, with a sun and a moon on its side; it stands with its tail to the south, and a chain goes to the post.
  private wagon(): void {
    const { of } = this, [x, y] = [63.5, 41], red = { stuff: 'cloth', round: 0 } as const;
    this.box([x, y, 0.95], [1.15, 2.5, 0.1], wood);
    for (const s of [-1, 1]) {
      this.box([x + s * 1.15, y, 1.95], [0.05, 2.5, 0.95], { stuff: 'clay', shade: 1.15, round: 0.02 });
      this.box([x + s * 1.21, y - 0.9, 2], [0.02, 0.42, 0.42], { stuff: 'gold', round: 0.02 }); this.box([x + s * 1.21, y + 0.9, 2], [0.02, 0.3, 0.42], { stuff: 'salt', round: 0.02 });
      for (const z of [1.02, 2.9]) { this.box([x + s * 1.2, y, z], [0.05, 2.55, 0.07], { ...wood, stuff: 'gold' }); }
      for (const b of [-1.6, 1.6]) { this.round([x + s * 1.38, y + b, 0.72], 0.72); }
    }
    this.box([x, y - 2.5, 1.95], [1.15, 0.05, 0.95], { stuff: 'clay', shade: 1.1, round: 0.02 });
    of.hung({ many: [12, 10], stuff: 'sack', shade: 1, whole: true, at: WendingThings.tilt.bind(undefined, [x, y]),
      about: WendingThings.ridge.bind(undefined, [x, y]) });
    this.box([x, y + 2.9, 0.98], [1, 0.42, 0.05], { ...wood, shade: 1.1 });
    for (const s of [-0.5, 0.5]) { of.beam([x + s, y - 2.5, 0.8], [x + s * 1.2, y - 4.4, 0.1], [0.12, 0.12], wood); }
    of.hung({ many: [6, 6], ...red, at: WendingThings.curtain.bind(undefined, [x, y]) });
    for (let i = 0; i < 20; i++) {
      const t = (i + 0.5) / 20;
      of.piece({ at: [64.9 + 4.2 * t, 42.6 - 0.2 * t, 0.06 + 0.7 * (2 * t - 1) ** 4], half: [0.1, 0.035, 0.035], stuff: 'iron', round: 0 });
    }
  }
  // The wagon's cover, which goes over it in half a round; the middle of that; and the red cloth at its tail.
  private static tilt(this: void, [x, y]: U, a: number, b: number): V {
    const turn = (a - 0.5) * Math.PI;
    return [x + Math.sin(turn) * 1.35, y - 2.75 + 5.5 * b, 2.85 + Math.cos(turn) * 0.85];
  }
  private static ridge(this: void, [x, y]: U, b: number): V { return [x, y - 2.75 + 5.5 * b, 2.5]; }
  private static curtain(this: void, [x, y]: U, a: number, b: number): V {
    return [x - 0.9 + 1.8 * a, y + 2.58 + 0.06 * Math.sin(a * 9), 2.7 - 1.3 * b];
  }
  private round([x, y, z]: V, far: number): void {
    const { of } = this;
    for (let i = 0; i < 12; i++) {
      const turn = i / 12 * 2 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
      of.piece({ at: [x, y + c * far * 0.93, z + s * far * 0.93], half: [0.07, far * 0.27, 0.07],
        ways: [[1, 0, 0], [0, -s, c], [0, c, s]], ...wood });
      if (i % 2) { of.beam([x, y, z], [x, y + c * far * 0.9, z + s * far * 0.9], [0.06, 0.06], wood); }
    }
    of.piece({ at: [x, y, z], half: [0.12, 0.13, 0.13], ...wood });
  }
  // The chapel's squat bell-cote, over its door.
  private cote(): void {
    const { of } = this, [x, y, z] = [61, 25.5, 7.4];
    for (const s of [-1, 1]) { this.box([x + s * 0.72, y, z], [0.2, 0.34, 0.95], { ...stone, stuff: 'salt', shade: 0.85 }); }
    this.box([x, y, z - 1], [0.95, 0.36, 0.3], { ...stone, stuff: 'salt', shade: 0.85 });
    of.piece({ at: [x, y, z + 1.3], half: [1.1, 0.42, 0.42], taper: 0.95, stuff: 'slate', shade: 1.2, round: 0 });
    of.turned([x, y, z - 0.2], [[0.38, 0], [0.3, 0.12], [0.24, 0.45], [0.1, 0.6], [0, 0.62]], 'gold', { sides: 14, shade: 0.6 });
  }
  // The mill's wheel, which goes round where the life has let the water on to it.
  static readonly round = { at: [16, 0.75], of: 'mill_wheel' } as const;
  private wheel(): void {
    const { of } = this, [y, z] = WendingThings.round.at, x = 40.5, far = 2.25, wood = { stuff: 'wood', round: 0.02, turns: true } as const;
    for (let i = 0; i < 16; i++) {
      const turn = i / 16 * 2 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
      for (const a of [-0.55, 0.55]) {
        of.piece({ at: [x + a, y + c * far, z + s * far], half: [0.06, far * 0.2, 0.12], ways: [[1, 0, 0], [0, -s, c],
          [0, c, s]], ...wood });
        if (i % 2) { of.beam([x + a, y, z], [x + a, y + c * far, z + s * far], [0.1, 0.1], wood); }
      }
      of.piece({ at: [x, y + c * far, z + s * far], half: [0.55, 0.24, 0.03], ways: [[1, 0, 0], [0, c, s], [0, -s, c]],
        ...wood, shade: 0.8 });
    }
    of.beam([x - 0.9, y, z], [42.6, y, z], [0.24, 0.24], wood);
  }
  // The sheaf over the inn's door, on a beam; the ladder's hatch in the chapel; a cheese on the shop's counter.
  private hung(): void {
    const { of } = this;
    of.beam([73.3, 41.6, 2.9], [71.9, 41.6, 2.9], [0.12, 0.12], wood);
    of.turned([72.1, 41.6, 1.9], [[0.3, 0], [0.13, 0.42], [0.14, 0.5], [0.36, 0.95], [0, 1]], 'sack', { sides: 14, shade: 1.5 });
    this.box([58.5, 24.3, 2.65], [0.5, 0.5, 0.05], { ...wood, shade: 0.6 });
    of.turned([42.3, 53.5, 1.18], [[0.28, 0], [0.3, 0.05], [0.28, 0.2], [0, 0.21]], 'salt', { sides: 16, shade: 0.9 });
  }
  // All that its record has, but for what is loose, which is moved (SolidPainter).
  private laid(): void {
    const things = new SolidThings(this.of);
    for (const [floor, all] of [WendingLaid.ground, WendingLaid.above].entries()) {
      for (const one of all) { if (!LooseMade.of[one.kind]) { things.put(one, PlanSolids.foot(one),
        floor * WendingPlan.up); } }
    }
  }
}
