import { grove } from './grove-measures';
import type { Leafage } from './leafage';
import { SquaredBody } from './solid-body';
import { SolidChance } from './solid-chance';
import type { U, V } from './solid-types';
import { Ways } from './solid-ways';
import type { Solids } from './solids';

// What the grove ends in at its two sides, so that it is a room of the gardens: a clipped hedge, open where a way goes
// out, and a row of tall dark trees behind that.
export class GroveEdges {
  private static readonly hedges = [[-1.5, 0, 15.5, 22], [-1.5, 0, 25, 30.5], [-1.5, 1, 7.6, 9], [-1.5, 1, 12, 15],
    [-1.5, 2, 0.8, 6.9],
    [21.5, 0, 16, 22], [21.5, 0, 25, 30.5], [21.5, 1, 7.6, 15], [21.5, 2, 0.8, 6.9]] as const;
  private static readonly trees = [[-3.6, 0, 17.2], [-3.9, 0, 20.6], [-3.5, 0, 26.6], [-3.9, 0, 29.8], [-3.5, 1, 8],
    [-3.8, 1, 13.4], [-3.4, 2, 1.8], [-3.8, 2, 5.2],
    [24.6, 0, 17.4], [24.3, 0, 20.8], [24.6, 0, 26.4], [24.2, 0, 29.6], [24.5, 1, 8.6], [24.2, 1, 12.4],
      [24.5, 2, 1.6], [24.2, 2, 5]] as const;
  constructor(private readonly of: Solids, private readonly leaves: Leafage) {}
  put(): void {
    for (const [x, nth, from, to] of GroveEdges.hedges) { this.hedge(x, grove.terraces[nth]!.up, from, to); }
    for (const [x, nth, y] of GroveEdges.trees) { this.tree(x, y, grove.terraces[nth]!.up); }
    for (const [from, to] of [[-10.6, -5.4], [26.4, 31.6]] as const) { this.wood(from, to); }
  }
  private hedge(x: number, up: number, from: number, to: number): void {
    const { of, leaves, leaves: { chance: r } } = this, long = to - from, look = GroveEdges.round.bind(undefined,
      [x, up],
      [from, to]);
    of.hung({ many: [9, Math.ceil(long * 2.2)], stuff: 'leaf', shade: 0.5, whole: true, at: look,
      about: GroveEdges.stem.bind(undefined, [x, up + 0.5], [from, to]) });
    for (let y = from + 0.3; y < to; y += 0.6) {
      of.bodies.push(new SquaredBody([x, y, up + 0.62], [0.36, 0.31, 0.5], Ways.plain));
    }
    // Clipped once, and grown since: leaf by leaf over all of it, thick on its top.
    for (let i = 0; i < long * 34 + 30; i++) {
      const across = 0.5 + 0.5 * r.of(-1, 1) * r.next() ** 0.4, [a, b, c] = look(across, i < 30 ? 1 - r.of(0,
        0.5) / long : r.next());
      leaves.put({ kind: i % 2 ? 'mass' : 'ragged', at: [a, b + 0.04, c + r.of(-0.02, 0.07)], size: r.of(0.2, 0.33),
        turn: r.of(0, 6.28), hue: r.of(0.2, 0.46), whole: true, free: 0.3,
        shade: 0.5 + 0.42 * Math.max(0, c - up) / 1.4 + r.of(0, 0.12) });
    }
  }
  private static stem(this: void, [x, up]: U, [from, to]: U, down: number): V { return [x, from + (to - from) * down,
    up]; }
  // A long low loaf, no two places of which are quite as high or as wide, and which closes at its ends.
  private static round(this: void, [x, up]: U, [from, to]: U, across: number, down: number): V {
    const { noise } = SolidChance, y = from + (to - from) * down, end = Math.min(1, Math.min(y - from, to - y) / 0.5);
    const shut = Math.sqrt(Math.max(0, 1 - (1 - end) ** 2)), turn = (1 - across) * Math.PI, [c, s] = [Math.cos(turn),
      Math.sin(turn)];
    const tall = (1.3 + 0.36 * noise(y * 0.8, x, 3) + 0.14 * noise(y * 2.3, x, 5)) * (0.3 + 0.7 * shut);
    const wide = (0.5 + 0.2 * noise(y * 0.9, x, 9)) * (0.3 + 0.7 * shut);
    return [x + Math.sign(c) * Math.abs(c) ** 0.6 * wide, y, up - 0.05 + Math.abs(s) ** 0.6 * tall];
  }
  // Past that the old wood goes on, of which only the tops are seen.
  private wood(from: number, to: number): void {
    const { leaves, leaves: { chance: r } } = this;
    for (let x = from; x <= to; x += 2.6) {
      for (let y = 1; y < 33; y += 2.5) {
        const up = y < 6.9 ? 6.8 : y < 15 ? 3.4 : 0, high = up + r.of(2.2, 3.4), hue = r.of(0.1, 0.5),
          [p, q] = [x + r.of(-0.7, 0.7), y + r.of(-0.6, 0.6)];
        for (let i = 0; i < 15; i++) {
          const turn = i * 2.4, out = Math.sqrt((i + 0.5) / 15);
          leaves.put({ kind: i % 2 ? 'mass' : 'ragged', at: [p + Math.cos(turn) * out * 1.35, q + Math.sin(turn) * out * 1.1, high + 1.2 * (1 - out * out)], size: r.of(0.75, 1.05),
            turn: r.of(0, 6.28), hue: hue + r.of(-0.08, 0.08), free: 0.8, shade: 0.95 - 0.4 * out });
        }
      }
    }
  }
  // Narrow, and pointed, and closed down to the ground.
  private tree(x: number, y: number, up: number): void {
    const { leaves, leaves: { chance: r } } = this, tall = r.of(4.6, 6), wide = r.of(0.95, 1.2), hue = r.of(0.05, 0.25);
    for (let i = 0; i < 70; i++) {
      const h = (i / 70) ** 1.1, out = wide * Math.min(1, 0.55 + h * 2.5) * (1 - h) ** 0.65, turn = i * 2.4;
      leaves.put({ kind: i % 3 ? 'ragged' : 'spray', at: [x + Math.cos(turn) * out * 0.8, y + Math.sin(turn) * out * 0.7, up + 0.2 + h * tall], size: r.of(0.42, 0.62) * (1.1 - 0.5 * h),
        turn: r.of(-0.5, 0.5) + Math.PI * (i % 3 ? 0 : 1), hue: hue + r.of(-0.05, 0.12), whole: true, free: 0.5 + h,
          shade: 0.5 + 0.35 * h + r.of(0, 0.2) });
    }
  }
}
