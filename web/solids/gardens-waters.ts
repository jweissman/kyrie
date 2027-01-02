import { GardenPlan } from '../../src/topology/city/garden-plan';
import { Squares, type Rect } from '../../src/topology/city/squares';
import { GardensRough } from './gardens-rough';
import { LevelWater } from './level-water';
import { SolidStair } from './solid-stair';
import type { U, V } from './solid-types';
import type { Solids } from './solids';

// The stream of the king's gardens, and the lake that it comes to; and by that the aviary, whose galleries go round a
// tree, each over the last, in plain masses (GardenPlan).
export class GardensWaters {
  private static readonly over = 0.03;
  constructor(private readonly of: Solids) {}
  put(): void { this.stream(); this.lake(); this.stones(); this.decks(); this.ribs(); }
  // Through the second and the third of four, so far on from the one to the other.
  private static curve(this: void, t: number, [p, q, r, s]: readonly [number, number, number, number]): number {
    return q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)));
  }
  private static shallow(this: void): number { return 0.55; }
  // So far down the stream, from 0 at the grove to 1 at the lake, and so far across it.
  private static on(this: void, across: number, down: number): V {
    const { stream, half } = GardenPlan, last = stream.length - 1;
    const far = Math.max(0, Math.min(last - 0.001, down * last)), i = Math.floor(far);
    const before = stream[Math.max(0, i - 1)]!, after = stream[Math.min(last, i + 2)]!;
    const [a, b] = stream[i]!, [c, d] = stream[i + 1]!;
    const t = far - i, { curve } = GardensWaters;
    const way = [curve(t, [before[0], a, c, after[0]]), curve(t, [before[1], b, d, after[1]])] as const;
    const long = Math.hypot(c - a, d - b), out = (across - 0.5) * 2 * half;
    return [way[0] + (d - b) / long * out, way[1] - (c - a) / long * out, GardensWaters.over];
  }
  private stream(): void {
    const { of, of: { chance: r } } = this;
    of.hung({ many: [6, 70], out: [0, 0, 1], stuff: 'pool', shade: 109, whole: true, at: GardensWaters.on,
      worn: GardensWaters.shallow });
    for (let i = 0; i < 64; i++) {
      for (const side of [-0.06, 1.06]) {
        const [x, y] = GardensWaters.on(side, (i + r.next()) / 64);
        this.rock([x, y], r.of(0.3, 0.62));
      }
    }
  }
  private rock([x, y]: U, size: number): void {
    this.of.turned([x, y, -0.15], [[size, 0], [size * 1.05, size * 0.3], [size * 0.7, size * 0.7], [0, size * 0.8]],
      'rock',
      { sides: 8, shade: this.of.chance.of(0.9, 1.3) });
  }
  private lake(): void {
    const { of, of: { chance: r } } = this, { at: [x, y], wide, deep } = GardenPlan.lake;
    of.hung(new LevelWater([x - wide, y - deep, 2 * wide, 2 * deep], GardensWaters.over + 0.005, 0.8, true)
      .sheet({ many: [40, 8], shade: 12 }));
    for (let i = 0; i < 54; i++) {
      const turn = i / 54 * 2 * Math.PI;
      this.rock([x + Math.cos(turn) * wide * 1.02, y + Math.sin(turn) * deep * 1.02], r.of(0.3, 0.7));
    }
  }
  private stones(): void {
    const { of, of: { chance: r } } = this;
    for (const [x, y] of [[66.4, 87.5], [67.5, 87.2], [68.6, 87.6], [69.7, 87.3], [90, 44.6], [91.1, 44.2],
      [92.2, 44.7], [93.3, 44.3]] as const) {
      of.turned([x, y, -0.1], [[0.5, 0], [0.52, 0.2], [0.4, 0.26], [0, 0.27]], 'paving', { sides: 12, shade: r.of(1.2,
        1.5) });
    }
  }
  // The galleries, where they are walked, but for the squares that a stair comes up through.
  private decks(): void {
    const { of } = this, { storey, stairs: { first_turn: first, second_turn: second }, size, aviary } = GardenPlan;
    const holes: readonly Rect[] = [first, second, first];
    for (const [i, hole] of holes.entries()) {
      const up = (i + 1) * storey, near = GardenPlan.floor(i + 1).filter(([x, y]) =>
        GardenPlan.far([x, y], aviary.at) < aviary.wide + 2);
      for (const [x, y, w, h] of new Squares(size, near).less([hole]).rects()) {
        of.piece({ at: [x + w / 2, y + h / 2, up - 0.1], half: [w / 2, h / 2, 0.1], stuff: 'wood', round: 0.01,
          fine: 3, shade: 1.3 });
      }
      for (const [out, high] of [[aviary.wide - 0.4, 0.95], [aviary.within - 0.1, 0.95]] as const) { this.round(out,
        up + high, 0.07); }
      const [x, y, w, h] = hole, look = { stuff: 'wood', shade: 1.2 } as const;
      new SolidStair(of, { at: [x, y, w, h], from: up - storey, rise: storey, up: i === 1 ? 0 : 2, many: 12,
        look }).steps()
        .walls({ thick: 0.06, over: 0.4, post: false });
    }
  }
  private round(out: number, z: number, thick: number): void {
    const [x, y] = GardenPlan.aviary.at, many = 24;
    const ring = Array.from({ length: many + 1 }, (_, i): V => [x + Math.cos(i / many * 2 * Math.PI) * out,
      y + Math.sin(i / many * 2 * Math.PI) * out, z]);
    for (const [i, to] of ring.slice(1).entries()) {
      this.of.beam(ring[i]!, to, [thick, thick], { stuff: 'iron', shade: 1.6, fine: 4 });
    }
  }
  // Its ribs, which meet over the tree in a crown; and the tree.
  private ribs(): void {
    const { of } = this, { at: [x, y], wide } = GardenPlan.aviary, top = 13.4, many = 16;
    for (let i = 0; i < many; i++) {
      const turn = (i + 0.5) / many * 2 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
      const line = [[wide, 0], [wide, top], [wide * 0.86, top + 2], [wide * 0.5, top + 3.5], [1, top + 4.2]] as const;
      for (const [k, [a, b]] of line.slice(1).entries()) {
        const [p, q] = line[k]!;
        of.beam([x + c * p, y + s * p, q], [x + c * a, y + s * a, b], [0.14, 0.14], { stuff: 'iron', shade: 1.8,
          fine: 5 });
      }
    }
    for (const [out, z] of [[wide, 2.6], [wide, top], [wide * 0.5, top + 3.5],
      [1, top + 4.2]] as const) { this.round(out, z, 0.12); }
    of.turned([x, y, top + 4.2], [[0.5, 0], [0.7, 0.3], [0.2, 0.6], [0.08, 1.6], [0, 1.7]], 'gold', { sides: 10 });
    new GardensRough(of).tree([x, y], 1.55);
  }
}
