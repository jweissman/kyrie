import { grand } from './grand-measures';
import { Masonry } from './masonry';
import type { U } from './solid-types';
import type { Solids } from './solids';

// What the King's Court is gone about on: its flags, with a lighter way along the middle; the gardens' floors on three
// sides of it, each held up by a wall; and the three stairs between.
export class GrandGround {
  private readonly masonry: Masonry;
  constructor(private readonly of: Solids) { this.masonry = new Masonry(of); }
  put(): void { this.court(); this.gardens(); this.walls(); this.stairs(); }
  private court(): void {
    const { west, east, wall, near, axis, tall, wide } = grand;
    this.of.piece({ at: [wide / 2, 24, -0.35], half: [wide / 2 - 1, 11, 0.2], stuff: 'dirt', round: 0, fine: 4 });
    for (let y = wall - 0.5; y < tall + 1; y += 1.5) {
      for (const [a, b] of y < near - 1 ? [[west, axis - 2], [axis + 2, east]] as const : [[1, axis - 2],
        [axis + 2, wide - 1]] as const) { this.flags([a, b], [y, y + 1.5], [1.8, 2.3], [1.05, 0]); }
      for (const a of [y, y + 0.75]) { this.flags([axis - 2, axis + 2], [a, a + 0.75], [0.95, 1.05], [1.5, 0]); }
    }
  }
  private flags([from, to]: U, [a, b]: U, long: U, [shade, up]: U): void {
    const { of, of: { chance: r } } = this;
    this.masonry.row(from, to, long, (c, d) => {
      of.piece({ at: [(c + d) / 2, (a + b) / 2, up - 0.1 + r.of(-0.01, 0.006)], half: [(d - c) / 2 - r.of(0.008, 0.016),
        (b - a) / 2 - r.of(0.008, 0.016), 0.1], round: 0.03, rough: 0.012, fine: 2.4, stuff: 'paving',
      shade: shade * r.of(0.9, 1.1) });
    });
  }
  // Walks of pale flags, and what the hedges stand in between them.
  private gardens(): void {
    const { of } = this, { up, west, east, axis, stair, wall, near, house, sides } = grand;
    for (const [a, b, c, d] of [[1, west, house.row, sides.from], [east, 35, house.row, sides.from],
      ...sides.at.flatMap(x => [[x < axis ? 1 : east, x - sides.half], [x + sides.half, x < axis ? west : 35]].map(
        ([e, f]) => [e!, f!, sides.from, near] as const)),
      [west, axis - stair.half, house.row, wall], [axis + stair.half, east, house.row, wall],
      [axis - stair.half, axis + stair.half, house.row, stair.from]] as const) {
      of.piece({ at: [(a + b) / 2, (c + d) / 2, up - 0.35], half: [(b - a) / 2, (d - c) / 2, 0.24], stuff: 'dirt',
        round: 0, fine: 4 });
    }
    for (let y: number = house.row; y < stair.from; y += 1.333) {
      this.flags([1, axis - 2], [y, y + 1.333], [1.7, 2.2], [1.2, up]);
      this.flags([axis - 2, axis + 2], [y, y + 1.333], [0.95, 1.05], [1.5, up]);
      this.flags([axis + 2, 35], [y, y + 1.333], [1.7, 2.2], [1.2, up]);
    }
    for (const [a, b] of [[west, axis - stair.half], [axis + stair.half, east]] as const) {
      for (const y of [10, 11.5]) { this.flags([a, b], [y, y + 1.5], [1.2, 1.5], [1.2, up]); }
    }
    for (const [a, b] of [[1, west], [east, 35]] as const) {
      for (let y = 10; y < near - 0.5; y += 1.333) { this.sides([a, b], y); }
    }
  }
  // None where a stair goes down through them.
  private sides([a, b]: U, y: number): void {
    const { up, sides: { at, half, from, to } } = grand, x = at.find(s => s > a && s < b)!;
    if (y + 1 > from && y < to) {
      this.flags([a, x - half], [y, y + 1.333], [1, 1.3], [1.2, up]);
      this.flags([x + half, b], [y, y + 1.333], [1, 1.3],
        [1.2, up]);
    } else { this.flags([a, b], [y, y + 1.333], [1.5, 1.9], [1.2, up]); }
  }
  // What holds the gardens up, seen from the court: courses of pale stone under a coping.
  private walls(): void {
    const { west, east, axis, stair, wall, near, sides } = grand;
    this.held([west, axis - stair.half], wall); this.held([axis + stair.half, east], wall);
    for (const x of sides.at) {
      const [a, b] = x < axis ? [1, west] : [east, 35];
      this.held([a, x - sides.half], near); this.held([x + sides.half, b], near);
    }
    for (const x of [1.3, west - 0.3, east + 0.3, 34.7]) { this.pier(x, near - 0.1); }
    for (const x of [west + 0.1, east - 0.1]) { this.pier(x, wall); }
    for (const [x, side] of [[west, -1], [east, 1]] as const) {
      for (let y: number = wall; y < near; y += 1.5) {
        for (const z of [0.4, 1.2, 1.97]) {
          this.of.piece({ at: [x + side * 0.25, y + 0.75, z], half: [0.25, 0.74, 0.39], stuff: 'wall', shade: 1.3,
            round: 0.03, fine: 2 });
        }
      }
      this.of.piece({ at: [x + side * 0.15, (wall + near) / 2, 2.44], half: [0.28, (near - wall) / 2, 0.08],
        stuff: 'wall', shade: 1.5, round: 0.03, fine: 3 });
    }
  }
  // Where a wall ends, a pier with a ball on it, which nobody can be behind.
  private pier(x: number, y: number): void {
    const { of } = this, { up } = grand, look = { stuff: 'wall', shade: 1.45, round: 0.04, fine: 2 } as const;
    of.piece({ at: [x, y, up / 2 + 0.15], half: [0.42, 0.42, up / 2 + 0.15], ...look });
    of.piece({ at: [x, y, up + 0.38], half: [0.5, 0.5, 0.08], ...look });
    of.turned([x, y, up + 0.46], [[0.12, 0], [0.1, 0.06], [0.26, 0.2], [0.26, 0.34], [0.12, 0.48], [0, 0.5]], 'wall',
      { sides: 14, shade: 1.4 });
  }
  private held(along: U, y: number): void {
    this.masonry.wall(along, [y, 0], [0.5, 0.42, 0.42, 0.42, 0.56], { long: [1.1, 1.7], out: [-0.02, 0.02],
      look: { stuff: 'wall', shade: 1.35, round: 0.04, rough: 0.012, fine: 2 } });
    this.masonry.core(along, [0, 2.3], y);
    this.of.piece({ at: [(along[0] + along[1]) / 2, y - 0.1, 2.44], half: [(along[1] - along[0]) / 2, 0.24, 0.08],
      stuff: 'wall', shade: 1.5, round: 0.03, fine: 3 });
  }
  private stairs(): void {
    const { axis, stair, sides } = grand;
    this.flight([axis - stair.half, axis + stair.half], [stair.from, stair.to], stair.many);
    for (const x of sides.at) { this.flight([x - sides.half, x + sides.half], [sides.from, sides.to], sides.many); }
  }
  // Steps that go down to the south between two low walls, each ending in a pier.
  private flight([a, b]: U, [from, to]: U, many: number): void {
    const { of } = this, { up } = grand, deep = (to - from) / many, rise = up / many;
    for (let i = 0; i < many; i++) {
      const high = up - rise * i, y = from + deep * i;
      of.piece({ at: [(a + b) / 2, y + deep / 2 + 0.03, high - 0.3], half: [(b - a) / 2 - 0.02, deep / 2 + 0.05, 0.3],
        stuff: 'paving', shade: 1.5, round: 0.03, rough: 0.006, fine: 2.5, whole: true });
    }
    for (const x of [a + 0.18, b - 0.18]) {
      of.beam([x, from, up + 0.2], [x, to, 0.2], [0.36, 0.5], { stuff: 'wall', shade: 1.45, round: 0.04 });
      of.piece({ at: [x, to + 0.1, 0.5], half: [0.3, 0.3, 0.5], stuff: 'wall', shade: 1.45, round: 0.04 });
      of.piece({ at: [x, to + 0.1, 1.04], half: [0.36, 0.36, 0.06], stuff: 'wall', shade: 1.55, round: 0.03 });
    }
  }
}
