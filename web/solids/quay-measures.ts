import type { V } from './solid-types';

// Where the parts of one bay of a quay are, in squares from its own first corner; the quay's top is at a height of 0.
// edge: the row where the water begins, and water how high that lies; wall: the store's front; lip: the edge of the
// gallery over it, which is so high (up); loft: the wall that stands behind the gallery.
export const quay = { from: -1.6, to: 16.8, edge: 9.35, water: -2.55, wall: 4.4, lip: 5.4, up: 4, loft: 2,
  lamp: [7.18, 5.94, 2.62] as V, mouth: { x: 4.5, half: 1.5, spring: 1.45 }, posts: [1.9, 7.35, 14.3],
  stair: { foot: 14, top: 10, near: 5.46, far: 7.25, landing: 7.95 } } as const;
