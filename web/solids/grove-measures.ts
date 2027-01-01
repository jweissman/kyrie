import type { U } from './solid-types';

// A terrace of the grove: how high it is; the row that it ends at to the south; its pool, by its middle and how wide
// and deep; the water that leaves that, place by place; and its ground, in oblongs, round whatever goes down through
// it.
// deep: how far down its water has cut, which has to stay over whatever is under it.
export interface Terrace { up: number; lip: number; deep: number; pool: readonly [number, number, number, number];
runs: readonly U[];
  ground: readonly (readonly [number, number, number, number])[] }

// The corner of the grove where the spring falls (DR-736, DR-738), from its own first corner, its lowest ground at 0.
// It is made from its section: three terraces, each so much over the next and further back; water goes down through
// all of them, on one line (fall); and under the edge of the middle one, behind the water, there is a hollow in the
// rock. stairs: each by its squares, and how high its foot is; the two on the west are the broad way, the others the
// back one.
export const grove = { fall: 13, rise: 3.4, water: -0.14, tree: [5, 18.7], crown: 9.6,
  hollow: { from: 8, to: 19, back: 12, over: 2.42, thick: 0.26 },
  stairs: [{ at: [1, 14, 2, 5], foot: 0 }, { at: [17, 9, 2, 4], foot: 0 }, { at: [4, 3, 3, 4], foot: 3.4 },
    { at: [18, 4, 2, 3], foot: 3.4 }],
  // Stones that stand in the water: where, how large, and on which terrace.
  stones: [[16.5, 20.1, 0.3, 0], [17.7, 21.7, 0.24, 0], [18.3, 25.4, 0.34, 0], [18.7, 27.6, 0.22, 0], [12.1, 20, 0.34,
    0], [12.7, 11.6, 0.24, 3.4],
    [13.2, 14.1, 0.26, 3.4], [13.3, 4.6, 0.22, 6.8]],
  terraces: [
    { up: 0, lip: 99, deep: 0.72, pool: [13, 17.9, 3.8, 2.7], runs: [[16.2, 19.3], [17.3, 20.8], [17.7, 22.6],
      [18.5, 24.8],
      [19.2, 31]],
      ground: [[-11, 11.9, 44, 22.1]] },
    { up: 3.4, lip: 15.2, deep: 0.52, pool: [13, 9.25, 2.5, 1.95], runs: [[13, 10.4], [12.8, 12.6], [13, 15.6]],
      ground: [[-11, 7, 12, 8.2], [1, 7, 2, 7], [3, 7, 14, 4.9], [3, 11.9, 14, 3.3], [17, 7, 2, 2], [17, 13, 2, 2.2],
        [19, 7, 14, 8.2]] },
    { up: 6.8, lip: 7.1, deep: 0.6, pool: [13, 2.65, 2.9, 1.65], runs: [[13, 3.6], [13.2, 5.2], [13, 7.6]],
      ground: [[-11, 0, 15, 7.1], [4, 0, 3, 3], [7, 0, 11, 7.1], [18, 0, 2, 4],
        [20, 0, 13, 7.1]] }] as readonly Terrace[],
} as const;
