import type { V } from './solid-types';

// Where the parts of one bay of a quay are, in squares from its own first corner; the quay's top is at a height of 0.
// edge: the row where the water begins, and water how high that lies; wall: the store's front; lip: the edge of the
// gallery over it, which is so high (up); door: the Salt-Wives' own, and slab where they
// salt the catch; loft: the wall that stands behind the gallery.
export const quay = { from: -15.4, to: 25.4, edge: 9.35, water: -2.55, wall: 4.4, lip: 5.4, up: 4, loft: 2,
  lamp: [7.18, 5.94, 2.62] as V, mouth: { x: 4.5, half: 1.5, spring: 1.45 },
  door: { x: 0, half: 0.62, spring: 1.4 },
  slab: { at: [-2.3, 6.15], half: [0.75, 0.36], high: 0.78 }, net: [-3.3, -1.1],
  posts: [-14.9, -9.3, -3.7, 1.9, 7.35, 14.3, 19.9, 25.3],
  stair: { foot: 14, top: 10, near: 5.46, far: 7.25, landing: 7.95 } } as const;
