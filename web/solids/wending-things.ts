import { WendingPlan, type House } from '../../src/topology/village/wending-plan';
import { Cottage, type Build } from './cottage';
import { Masonry } from './masonry';
import type { Finish, Room, V } from './solid-types';
import type { Solids } from './solids';

const wood = { stuff: 'wood', round: 0.02 } as const, stone = { stuff: 'wall', round: 0.05, rough: 0.03, fine: 2 } as const;

// What stands at Wending Cross: its houses and what is in them; the things on the green; and the low walls.
export class WendingThings {
  private static readonly builds: Readonly<Record<keyof typeof WendingPlan.houses, Build>> = {
    sheaf: { walls: 'salt', shade: 0.72, framed: true, roof: 'sack', steep: 0.78, stack: [76.5, 34.5], shutters: 1 },
    stable: { walls: 'wood', shade: 0.95, roof: 'sack' }, chapel: { walls: 'salt', shade: 0.85, roof: 'slate', steep: 1.1 },
    shop: { walls: 'wall', shade: 1.2, roof: 'sack', stack: [45.5, 57.4], shutters: 0.8 },
    mill: { walls: 'wall', shade: 1.05, roof: 'slate' }, cottage_1: { walls: 'salt', shade: 0.62, roof: 'sack', stack: [65.6, 65] },
    cottage_2: { walls: 'wall', shade: 1.15, roof: 'sack', stack: [59.4, 74] }, cottage_3: { walls: 'salt', shade: 0.68, roof: 'sack', stack: [50.6, 75] },
    cottage_4: { walls: 'wall', shade: 1.2, roof: 'sack', stack: [34.4, 75.5] }, cottage_5: { walls: 'salt', shade: 0.6, roof: 'sack', stack: [15.5, 74.6] } };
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
    this.walls(); this.cross(); this.pump(); this.wagon(); this.cote(); this.wheel(); this.inn(); this.chapel(); this.shop(); this.mill(); this.yard();
    this.graves();
  }
  private box(at: V, half: V, look: Finish): void { this.of.piece({ at, half, ...look }); }
  private walls(): void {
    const { of, of: { chance: r } } = this, masonry = new Masonry(of);
    for (const [a, b, c, d] of WendingPlan.walls) {
      const level = c > a, side = level ? b + 0.5 : a + 0.5;
      for (const [z, half] of [[0.2, 0.3], [0.62, 0.24]] as const) {
        masonry.row(level ? a : b, level ? c : d, [0.7, 1.2], (p, q) => {
          const mid = (p + q) / 2, long = (q - p) / 2 - 0.012;
          this.box([level ? mid : side, level ? side : mid, z], [level ? long : half, level ? half : long, 0.215], { ...stone, shade: r.of(0.85, 1.15) });
        });
      }
      this.box([level ? (a + c) / 2 : side, level ? side : (b + d) / 2, 0.9], [level ? (c - a) / 2 : 0.3, level ? 0.3 : (d - b) / 2, 0.07], { ...stone, shade: 1.15, fine: 2 });
    }
    // The lychgate, under its own small roof.
    for (const x of [59.9, 62.1]) { for (const y of [28.9, 30.1]) { of.beam([x, y, 0], [x, y, 2.3], [0.2, 0.2], wood); } }
    for (const s of [-1, 1]) { of.beam([61 + s * 0.95, 28.3, 2.72], [61 + s * 0.95, 30.7, 2.72], [1, 0.14], { ...wood, stuff: 'slate' }); of.piece({ at: [61 + s * 0.72, 29.5, 2.72], half: [1, 1.2, 0.06],
      ways: [[0.8, 0, -s * 0.6], [0, 1, 0], [s * 0.6, 0, 0.8]], stuff: 'slate', shade: 1.2, round: 0.02 }); }
  }
  // Two steps and a shaft broken off; its head lies on its face by the trough, for horses to stand on.
  private cross(): void {
    const { of } = this;
    this.box([49, 42, 0.12], [1, 1, 0.16], { ...stone, shade: 1.1 }); this.box([49, 42, 0.42], [0.66, 0.66, 0.16], { ...stone, shade: 1.15 });
    of.piece({ at: [49, 42, 1.05], half: [0.2, 0.17, 0.5], ...stone, shade: 1.2, taper: 0.12 });
    of.piece({ at: [49.05, 42, 1.56], half: [0.15, 0.13, 0.09], ways: [[0.94, 0, 0.34], [0, 1, 0], [-0.34, 0, 0.94]], ...stone, shade: 1.25 });
    this.box([56.6, 45.3, 0.05], [0.62, 0.55, 0.09], { ...stone, shade: 1.1, round: 0.08 });
    this.box([3.5, 48.5, 0.4], [0.24, 0.14, 0.55], { ...stone, shade: 1.3, round: 0.08 });
  }
  private pump(): void {
    const { of } = this;
    of.beam([51.5, 44.6, 0], [51.5, 44.6, 1.7], [0.34, 0.34], wood);
    of.beam([51.5, 44.6, 1.2], [52.4, 44.6, 1.1], [0.12, 0.12], { stuff: 'iron' });
    of.beam([51.5, 44.5, 1.55], [50.7, 44.1, 0.75], [0.07, 0.07], { stuff: 'iron' });
    for (const y of [44.12, 44.98]) { this.box([54.5, y, 0.36], [1.5, 0.08, 0.38], { ...stone, shade: 1.1 }); }
    for (const x of [53.05, 55.95]) { this.box([x, 44.55, 0.36], [0.08, 0.5, 0.38], { ...stone, shade: 1.1 }); }
    this.box([54.5, 44.55, 0.3], [1.4, 0.36, 0.28], { stuff: 'pool', round: 0 });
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
    of.hung({ many: [12, 10], stuff: 'sack', shade: 1, whole: true, at: (a, b) => {
      const turn = (a - 0.5) * Math.PI; return [x + Math.sin(turn) * 1.35, y - 2.75 + 5.5 * b, 2.85 + Math.cos(turn) * 0.85];
    }, about: b => [x, y - 2.75 + 5.5 * b, 2.5] });
    this.box([x, y + 2.9, 0.98], [1, 0.42, 0.05], { ...wood, shade: 1.1 });
    for (const s of [-0.5, 0.5]) { of.beam([x + s, y - 2.5, 0.8], [x + s * 1.2, y - 4.4, 0.1], [0.12, 0.12], wood); }
    of.hung({ many: [6, 6], ...red, at: (a, b) => [x - 0.9 + 1.8 * a, y + 2.58 + 0.06 * Math.sin(a * 9), 2.7 - 1.3 * b] });
    of.beam([69.2, 42.4, 0], [69.2, 42.4, 1.3], [0.28, 0.28], wood);
    for (let i = 0; i < 20; i++) {
      const t = (i + 0.5) / 20;
      of.piece({ at: [64.9 + 4.2 * t, 42.6 - 0.2 * t, 0.06 + 0.7 * (2 * t - 1) ** 4], half: [0.1, 0.035, 0.035], stuff: 'iron', round: 0 });
    }
  }
  private round([x, y, z]: V, far: number): void {
    const { of } = this;
    for (let i = 0; i < 12; i++) {
      const turn = i / 12 * 2 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
      of.piece({ at: [x, y + c * far * 0.93, z + s * far * 0.93], half: [0.07, far * 0.27, 0.07], ways: [[1, 0, 0], [0, -s, c], [0, c, s]], ...wood });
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
  private wheel(): void {
    const { of } = this, [x, y, z] = [40.5, 16, 0.75], far = 2.25;
    for (let i = 0; i < 16; i++) {
      const turn = i / 16 * 2 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
      for (const a of [-0.55, 0.55]) {
        of.piece({ at: [x + a, y + c * far, z + s * far], half: [0.06, far * 0.2, 0.12], ways: [[1, 0, 0], [0, -s, c], [0, c, s]], ...wood });
        if (i % 2) { of.beam([x + a, y, z], [x + a, y + c * far, z + s * far], [0.1, 0.1], wood); }
      }
      of.piece({ at: [x, y + c * far, z + s * far], half: [0.55, 0.24, 0.03], ways: [[1, 0, 0], [0, c, s], [0, -s, c]], ...wood, shade: 0.8 });
    }
    of.beam([x - 0.9, y, z], [42.6, y, z], [0.24, 0.24], wood);
  }
  private table([x, y]: readonly [number, number], [a, b]: readonly [number, number]): void {
    this.box([x, y, 0.8], [a, b, 0.05], wood);
    for (const s of [-1, 1]) { for (const t of [-1, 1]) { this.box([x + s * (a - 0.1), y + t * (b - 0.1), 0.38], [0.06, 0.06, 0.38], wood); } }
  }
  private inn(): void {
    const { of, of: { chance: r } } = this;
    this.box([79.5, 36.5, 0.55], [0.35, 2.5, 0.55], { ...wood, shade: 0.75 }); this.box([79.5, 36.5, 1.13], [0.5, 2.6, 0.05], { ...wood, shade: 1.1 });
    for (const y of [34.6, 35.6, 37.4]) { of.turned([81.4, y, 0.35], [[0.3, 0], [0.38, 0.25], [0.38, 0.5], [0.3, 0.75], [0, 0.76]], 'wood', { sides: 12, shade: r.of(0.8, 1) }); }
    this.table([76, 42], [0.8, 0.75]); this.table([79, 41.6], [0.7, 0.45]);
    for (const [x, y] of [[76, 40.9], [76, 43.1]] as const) { this.box([x, y, 0.42], [0.75, 0.16, 0.05], wood); this.box([x, y, 0.2], [0.55, 0.1, 0.2], wood); }
    this.box([74.5, 37.5, 0.42], [0.35, 1.3, 0.06], wood); this.box([74.15, 37.5, 0.8], [0.06, 1.4, 0.8], { ...wood, shade: 0.8 });
    this.table([85, 34.6], [0.9, 0.5]);
    for (const [x, y] of [[75, 36], [80, 36], [85, 36]] as const) { this.box([x, y, 3.35], [0.6, 1.1, 0.25], wood); this.box([x, y, 3.65], [0.55, 1.05, 0.1], { stuff: 'sack', shade: 1.3, round: 0.08 }); }
    // The sheaf over its door, on a beam.
    of.beam([73.3, 41.6, 2.9], [71.9, 41.6, 2.9], [0.12, 0.12], wood);
    of.turned([72.1, 41.6, 1.9], [[0.3, 0], [0.13, 0.42], [0.14, 0.5], [0.36, 0.95], [0, 1]], 'sack', { sides: 14, shade: 1.5 });
  }
  private chapel(): void {
    for (const y of [15.5, 18.5, 21.5]) { for (const [x, a] of [[58.95, 0.85], [63.05, 0.85]] as const) {
      this.box([x, y, 0.46], [a, 0.2, 0.05], wood); this.box([x, y + 0.24, 0.72], [a, 0.04, 0.24], wood);
      for (const s of [-1, 1]) { this.box([x + s * (a - 0.1), y, 0.22], [0.06, 0.2, 0.22], wood); }
    } }
    this.box([61, 13.5, 0.5], [1, 0.35, 0.5], { ...stone, shade: 1.3 }); this.box([61, 13.5, 1.04], [1.1, 0.42, 0.05], { ...stone, shade: 1.5 });
    this.box([61, 13.5, 1.24], [0.05, 0.05, 0.14], { stuff: 'salt' }); this.box([61, 13.5, 1.43], [0.035, 0.035, 0.05], { stuff: 'flame', round: 0, cast: false });
    this.of.beam([62.5, 24.5, 0], [62.5, 24.5, 0.85], [0.12, 0.12], wood); this.of.turned([62.5, 24.5, 0.86], [[0, 0], [0.2, 0.02], [0.26, 0.07]], 'iron', { sides: 14 });
    this.box([58.5, 24.3, 2.9], [0.5, 0.5, 0.05], { ...wood, shade: 0.6 });
  }
  private shop(): void {
    const { of, of: { chance: r } } = this;
    this.box([41.5, 53.5, 0.5], [2.5, 0.35, 0.5], wood); this.box([41.5, 53.5, 1.03], [2.6, 0.45, 0.05], { ...wood, shade: 1.15 });
    for (const z of [0.5, 1.1, 1.7]) { this.box([39.4, 51.5, z], [0.3, 1.5, 0.03], wood); for (const y of [50.4, 51, 51.7, 52.4]) { of.turned([39.4, y, z + 0.03], [[0.1, 0], [0.16, 0.14], [0.1, 0.3], [0.13, 0.34]], 'clay', { sides: 10, shade: r.of(0.8, 1.2) }); } }
    // The coffin on its end, and a cheese.
    of.piece({ at: [46.5, 50.45, 1.02], half: [0.36, 0.2, 1], ...wood, shade: 1.1, taper: 0.25 });
    of.turned([42.3, 53.5, 1.08], [[0.28, 0], [0.3, 0.05], [0.28, 0.2], [0, 0.21]], 'salt', { sides: 16, shade: 0.9 });
    for (const [x, y] of [[45.5, 56.5], [46.4, 57.2], [46.3, 56.3]] as const) { of.turned([x, y, 0], [[0.3, 0], [0.4, 0.3], [0.34, 0.65], [0.1, 0.72]], 'sack', { sides: 12, shade: r.of(0.9, 1.1) }); }
  }
  private mill(): void {
    const { of } = this;
    for (const [z, tall] of [[0.15, 0.3], [0.62, 0.17]] as const) { of.turned([46.5, 13.5, z], [[1.35, 0], [1.4, 0.05], [1.4, tall], [0.3, tall + 0.03], [0, tall]], 'wall', { sides: 26, shade: 1.1 }); }
    of.beam([46.5, 13.5, 0.7], [46.5, 13.5, 2.8], [0.22, 0.22], wood);
    for (const [x, y] of [[49.9, 11], [50.3, 11.8], [49.8, 18]] as const) { of.turned([x, y, 0], [[0.3, 0], [0.42, 0.3], [0.34, 0.68], [0.1, 0.78]], 'sack', { sides: 12 }); }
  }
  private yard(): void {
    const { of, of: { chance: r } } = this;
    this.box([90.5, 49.5, 0.45], [0.4, 2.5, 0.12], wood); this.box([95.9, 48, 0.4], [1, 1, 0.42], { stuff: 'sack', shade: 1.1, round: 0.2, rough: 0.08 });
    for (const [x, y] of [[96.4, 34.5], [96.5, 35.4]] as const) { of.turned([x, y, 0], [[0.34, 0], [0.42, 0.3], [0.42, 0.6], [0.34, 0.9], [0, 0.91]], 'wood', { sides: 14, shade: r.of(0.8, 1) }); }
  }
  private graves(): void {
    const { of, of: { chance: r } } = this;
    for (const [x, y] of [[53, 12], [53.2, 20], [52.8, 23.4], [53.4, 26.8], [67.5, 11], [68.4, 23], [65.6, 27.4], [56.6, 27.6], [69.5, 25.4]] as const) {
      of.piece({ at: [x, y, 0.4], half: [0.34, 0.1, 0.5], ways: Masonry.tilted(of, 0.08), ...stone, shade: r.of(0.9, 1.25), round: 0.09 });
    }
  }
}
