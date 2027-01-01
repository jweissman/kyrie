import type { U, V } from './solid-types';

// Where the parts of a small court of the palace are, in squares from its own first corner; its floor is at a height of
// 0. wall: its north side, with the arch that the arcade ends at; lip: the edge of the terrace over that, which is so
// high (up); loft: the wall behind the terrace; gate: the low wall at its south, and how far out its piers stand.
export const court = { from: -2, to: 21, wall: 5, lip: 5.3, up: 4, loft: 2, lamp: [9, 5.62, 2.62] as V,
  mouth: { x: 9, half: 1.7, spring: 1.5 }, columns: [0.6, 3.5, 6.35, 11.65], south: 16,
  stair: { foot: 18, top: 14, near: 5.1, far: 7, landing: 12, many: 12 }, basin: { at: [9, 9.4] as U, out: 1.55 },
  trees: [[4.95, 5.75, 0], [4.9, 12.1, 0], [13.1, 12.1, 0], [2, 2.7, 4], [7.7, 2.7, 4], [10.3, 2.7, 4]] as readonly V[],
  gate: { at: 13, half: 2, high: 0.86 } } as const;
