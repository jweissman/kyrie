import { GardenPlan } from '../../src/topology/city/garden-plan';
import type { Rect } from '../../src/topology/city/squares';
import { LevelWater } from './level-water';
import { RoundFall } from './round-fall';
import { SolidStair } from './solid-stair';
import type { Finish, Line, U } from './solid-types';
import type { Solids } from './solids';

// The king's gardens in plain masses at their true size and height (GardenPlan, DR-751): the ground, the walls about
// it, the alley, the kings in their ring, the Rose Terrace and its stairs, the labyrinth, and the trees.
export class GardensRough {
  private static readonly robe: Line = [[0.62, 0], [0.6, 0.3], [0.44, 1.2], [0.5, 1.75], [0.42, 2], [0.16, 2.12],
    [0.15, 2.22], [0.25, 2.4], [0.25, 2.6], [0.13, 2.8], [0, 2.84]];
  private static readonly cone: Line = [[0.3, 0], [0.95, 0.12], [1, 0.3], [0.8, 0.62], [0.42, 0.88], [0, 1]];
  private static readonly ball: Line = [[0, -0.75], [0.55, -0.62], [0.92, -0.2], [1, 0.15], [0.72, 0.6], [0.34, 0.8],
    [0, 0.86]];
  constructor(private readonly of: Solids) {}
  put(): void {
    this.ground(); this.walls(); this.yews(); this.kings(); this.terrace(); this.labyrinth(); this.court();
    for (const [x, y] of GardenPlan.trees) { this.tree([x, y], this.of.chance.of(0.9, 1.25)); }
    for (const [x, y, size] of [[6, 8, 1.2], [14, 16, 1], [9, 28, 1.3], [22, 7, 1.1], [25, 35, 1], [40, 5, 1],
      [12, 37, 0.8],
      [70, 8, 1.2], [70, 38, 1], [74, 31, 0.9], [80, 42, 0.8], [66, 116, 1.2], [3, 116, 1], [22, 117, 1],
        [44, 117, 1.1]] as const) {
      this.tree([x, y], size);
    }
  }
  private box([x, y, w, h]: Rect, [from, to]: U, look: Finish): void {
    this.of.piece({ round: 0.05, fine: 4, ...look, at: [x + w / 2, y + h / 2, (from + to) / 2],
      half: [w / 2, h / 2, (to - from) / 2] });
  }
  // The lawn, in plots, but for the grove, which has its own; and gravel where one walks most.
  private ground(): void {
    for (let x = -11; x < 141; x += 8) {
      for (let y = -6; y < 130; y += 8) {
        if (x >= 77 && x < 121 && y < 34) { continue; }
        this.box([x, y, 8, 8], [-0.3, 0], { stuff: 'grass', round: 0, fine: 8, cast: false });
      }
    }
    const { at: [l, t], wide, tall } = GardenPlan.labyrinth, gravel = { stuff: 'dirt', shade: 2.1, round: 0,
      cast: false } as const;
    for (const at of [[l, t, wide, tall], [3, 62, 62, 3], [55, 34, 7, 9], [60, 23, 17, 2], [82, 86, 2, 3],
      [108, 75, 12, 2],
      [116, 60, 4, 15]] as const) { this.box(at, [-0.1, 0.03], gravel); }
  }
  // North of it stands the back of the theatre, and west and south a wall that is looked over; on the east the wall
  // of the court, with the gate to that.
  private walls(): void {
    const look = { stuff: 'wall', fine: 6 } as const;
    this.box([-4, -3, 81, 2], [0, 8.5], { ...look, shade: 0.9 });
    for (const at of [[-2, -1, 1.2, 122], [-2, 120.8, 124, 1.2], [121, 34, 1.2, 25], [121, 67, 1.2, 55]] as const) {
      this.box(at, [0, 3.4], look); this.box([at[0] - 0.15, at[1] - 0.15, at[2] + 0.3, at[3] + 0.3], [3.4, 3.6],
        { ...look, shade: 1.25 });
    }
    for (const y of [58, 66]) {
      this.box([120.6, y, 2, 1.6], [0, 4.6], { ...look, shade: 1.3 }); this.box([120.4, y - 0.2, 2.4, 2], [4.6, 4.9],
        { ...look, shade: 1.5 });
    }
    // The ground of the grove's two upper terraces ends in a wall on the west.
    this.box([76.4, -1, 0.8, 8.1], [0, 6.9], look); this.box([76.4, 7.1, 0.8, 8.1], [0, 3.5], look);
  }
  private yew([x, y]: U, [wide, tall]: U, shade = 0.55): void {
    this.of.turned([x, y, 0], GardensRough.cone.map(([r, z]) => [r * wide, z * tall]), 'leaf', { sides: 10,
      shade: shade * this.of.chance.of(0.85, 1.15) });
  }
  private yews(): void {
    const { alley: [x, y, w, h] } = GardenPlan, { chance: r } = this.of;
    for (let a = x + 1.6; a < x + w - 3; a += 1.5) {
      this.yew([a, y - 1.3], [1.35, r.of(4.4, 5.4)], 0.42);
      // Those on the near side are lower, so that one is seen between them.
      this.yew([a, y + h + 1.4], [1.3, r.of(2.5, 3)], 0.42);
    }
    for (const at of [[54, 34.6, 1, 5.4], [62.1, 34.6, 1, 8.6], [45, 38.9, 10, 1]] as const) {
      this.box(at, [0, 2.7], { stuff: 'leaf', shade: 0.6, fine: 2, rough: 0.04 });
    }
  }
  private kings(): void {
    const { of } = this, { at: [x, y], wide, many } = GardenPlan.kings, pale = { stuff: 'wall', shade: 1.7 } as const;
    of.turned([x, y, 0], [[wide, 0], [wide, 0.04], [0, 0.05]], 'paving', { sides: 40, cast: false, shade: 1.15 });
    for (let i = 0; i < 40; i++) {
      const turn = (i + 0.5) / 40 * 2 * Math.PI, out = wide + 1.6, at = [x + Math.cos(turn) * out,
        y + Math.sin(turn) * out] as const;
      if (at[0] > 58 && Math.abs(at[1] - 24) < 1.8 || at[1] > 33 && at[0] > 54.6 || at[1] > 37) { continue; }
      this.yew(at, [1.55, 4.1]);
    }
    for (let i = 0; i < many; i++) {
      const [a, b] = GardenPlan.king(i);
      this.box([a - 0.8, b - 0.8, 1.6, 1.6], [0, 1], { ...pale, shade: 1.35 });
      this.box([a - 0.95, b - 0.95, 1.9, 1.9], [1, 1.14], pale);
      if (i === many - 3) { continue; }
      of.turned([a, b, 1.14], GardensRough.robe.map(([r, z]) => [r * 1.15, z * 1.15]), 'wall',
        { sides: 14, shade: 1.6 });
      of.turned([a, b, 1.14 + 3.1], [[0.24, 0], [0.34, 0.26], [0.28, 0.24], [0, 0.05]], 'gold', { sides: 8 });
      const [c, d] = [(x - a) / 10.5, (y - b) / 10.5], up = 1.14 + 2;
      // The last, by the way out, holds one arm up the hill; the others have both hands on a sword.
      if (i === 1) { of.beam([a, b, up], [a - 0.5, b + 1.35, up + 0.55], [0.26, 0.26], pale); continue; }
      of.beam([a + c * 0.62, b + d * 0.62, 1.2], [a + c * 0.62, b + d * 0.62, 2.9], [0.13, 0.07], { stuff: 'iron' });
    }
  }
  private terrace(): void {
    const { of } = this, { terrace: [x, y, w, h], landing, storey: up, stairs, beds } = GardenPlan;
    const wall = { stuff: 'wall', fine: 4 } as const, top = { stuff: 'paving', shade: 1.15, round: 0.02,
      fine: 4 } as const;
    for (const at of [[x - 1, y, w - 10 + 1, h], [x + w - 10, y, 10, h], [landing[0] - 1, landing[1], landing[2] + 1,
      landing[3]]] as const) {
      this.box(at, [-0.2, up - 0.14], wall); this.box(at, [up - 0.14, up], top);
    }
    for (const at of [[x - 1, y + h - 0.3, 53, 0.3], [58, y + h - 0.3, 6, 0.3], [x + w - 0.3, y - 0.1, 0.3, h],
      [59, y, 5, 0.3],
      [x - 1, 40, 0.3, 15], [x - 1, 39.8, 44, 0.3]] as const) { this.rail(at, up); }
    for (let a = x + 4; a < 52; a += 6) { this.box([a, y + h, 0.9, 0.45], [0, up - 0.2], { ...wall, shade: 1.15 }); }
    for (const [a, b, c, d] of beds) {
      this.box([a, b, c, d], [up, up + 0.35], { ...wall, shade: 1.2 });
      this.box([a + 0.15, b + 0.15, c - 0.3, d - 0.3], [up + 0.3, up + 1], { stuff: 'leaf', fine: 0.7, rough: 0.09,
        round: 0.25 });
      for (let i = 0; i < 26; i++) {
        of.piece({ at: [a + of.chance.of(0.4, c - 0.4), b + of.chance.of(0.3, d - 0.1), up + of.chance.of(0.95, 1.1)],
          half: [0.11, 0.11, 0.09],
          stuff: 'cloth', shade: of.chance.of(1.2, 1.9), cast: false });
      }
    }
    const look = { stuff: 'paving', shade: 1.2 } as const;
    new SolidStair(of, { at: stairs.long_stair, from: 0, rise: up, up: 2, many: 18,
      look }).steps().walls({ thick: 0.15 });
    new SolidStair(of, { at: stairs.rose_stair, from: 0, rise: up, up: 3, many: 14, look }).steps().walls();
  }
  private labyrinth(): void {
    const { of } = this, { labyrinth: { high }, house: [x, y, w, h], mirror } = GardenPlan;
    for (const at of GardenPlan.hedges()) {
      this.box([at[0] + 0.06, at[1] + 0.06, at[2] - 0.12, at[3] - 0.12], [0, high], { stuff: 'leaf', shade: 0.85,
        round: 0.12,
        fine: 2, rough: 0.03 });
    }
    // The small stone house, and the still water with the sky in it.
    this.box([x, y, w, h], [0, 2.3], { stuff: 'wall', shade: 1.3 });
    for (const [side, lean] of [[-1, 0.62], [1, -0.62]] as const) {
      of.piece({ at: [x + w / 2, y + h / 2 + side * 1.15, 3], half: [w / 2 + 0.3, 1.55, 0.09], stuff: 'slate',
        round: 0.02, fine: 3,
        ways: [[1, 0, 0], [0, Math.cos(lean), Math.sin(lean)], [0, -Math.sin(lean), Math.cos(lean)]] });
    }
    of.piece({ at: [x + w / 2, y + h / 2, 2.95], half: [h / 2 - 0.1, w / 2, 0.68], ways: [[0, 1, 0], [-1, 0, 0],
      [0, 0, 1]], stuff: 'wall', taper: 0.96, round: 0, fine: 6, shade: 1.3 });
    this.box([x + w, y + 1, 0.06, 1.6], [0, 1.9], { stuff: 'wood', shade: 0.5 });
    const [a, b, c, d] = mirror;
    for (const at of [[a, b, c, 0.35], [a, b + d - 0.35, c, 0.35], [a, b, 0.35, d], [a + c - 0.35, b, 0.35,
      d]] as const) {
      this.box(at, [0, 0.4], { stuff: 'wall', shade: 1.5 });
    }
    of.hung(new LevelWater([a + 0.3, b + 0.3, c - 0.6, d - 0.6], 0.28, 0.8).sheet({ many: [12, 6], shade: 9 }));
  }
  private rail(at: Rect, up: number): void {
    const wall = { stuff: 'wall', fine: 4 } as const;
    this.box(at, [up, up + 0.75], { ...wall, shade: 1.3 });
    this.box([at[0] - 0.06, at[1] - 0.06, at[2] + 0.12, at[3] + 0.12], [up + 0.75, up + 0.87],
      { ...wall, shade: 1.6 });
  }
  tree([x, y]: U, size: number): void {
    const { of, of: { chance: r } } = this, tall = 5.2 * size;
    of.turned([x, y, -0.1], [[0.95 * size, 0], [0.5 * size, 0.5], [0.36 * size, 1.6], [0.3 * size, tall]], 'bark',
      { sides: 10 });
    for (let i = 0; i < 6; i++) {
      const turn = i * 2.4 + x, out = i ? 1.7 * size : 0, big = (i ? r.of(1.35, 1.75) : 2.1) * size;
      of.turned([x + Math.cos(turn) * out, y + Math.sin(turn) * out, tall + (i ? r.of(-0.5, 0.7) : 1.1) * size],
        GardensRough.ball.map(([a, b]) => [a * big, b * big]), 'leaf', { sides: 11, shade: r.of(0.75, 1.2) });
    }
  }
  // What is seen of the court through its gate: the grand fountain, over its paving.
  private court(): void {
    const { of } = this, at = [133, 63, 0] as const, pale = { shade: 1.6, sides: 24 } as const;
    this.box([122.4, 40, 18, 46], [-0.1, 0.05], { stuff: 'paving', round: 0, fine: 9, shade: 1.25, cast: false });
    of.turned(at, [[5, 0], [5, 0.8], [4.6, 0.85], [4.6, 0.55], [0, 0.55]], 'wall', pale);
    of.turned(at, [[0.9, 0.5], [0.5, 1.4], [0.5, 2.3], [2.4, 2.9], [2.5, 3.05], [0.4, 3], [0.3, 4.4], [1.2, 4.8],
      [1.2, 4.9], [0, 4.9]], 'wall', pale);
    for (const [out, top, foot] of [[2.6, 3, 0.6], [1.35, 4.9, 3]] as const) {
      of.hung(new RoundFall([133, 63], out, top, foot).sheet());
    }
  }
}
