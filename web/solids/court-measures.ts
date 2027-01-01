import type { U, V } from './solid-types';

// Where the parts of a small court of the palace are, in squares from its own first corner; its floor is at a height of
// 0. wall: its north side, with the arch that the arcade ends at; lip: the edge of the terrace over that, which is so
// high (up); loft: the wall behind the terrace; portal: what stands out round the arch, to
// which row, and how far on either side; gate: the low wall at its south, and how far out its piers stand.
export const court = { from: -2, to: 21, wall: 5, lip: 5.3, up: 4, loft: 2, portal: { front: 6, out: 2.65 },
  lamp: [9, 6.02, 2.66] as V,
  mouth: { x: 9, half: 1.95, spring: 1.5 }, columns: [0.2, 3.1], south: 16,
  stair: { foot: 18, top: 14, near: 5.1, far: 7, landing: 12, many: 12 }, basin: { at: [9, 9.4] as U, out: 0.84 },
  trees: [[4.7, 5.75, 0], [1.6, 2.7, 4], [4.6, 2.7, 4]] as readonly V[],
  bushes: [[4.9, 12.1, 0], [13.1, 12.1, 0]] as readonly V[],
  gate: { at: 13, half: 2, high: 0.62 } } as const;
