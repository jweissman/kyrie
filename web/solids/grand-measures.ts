// Where the parts of the King's Court of Dun Rierdan are, in squares from its own first corner, its floor at 0. All of
// it is on one line that goes north (axis): the fountain, the grand stair, the door of the house, and the old fortress
// over that. up: how high the gardens are, about three sides of it; wall: the row where they end to the south, on
// either side of the stair; house: the row of its front, and how high that goes.
export const grand = { axis: 18, wide: 36, tall: 29, up: 2.4, wall: 13, west: 9, east: 27, near: 25,
  stair: { half: 5, from: 10, to: 13, many: 12 }, sides: { at: [6, 30], half: 2, from: 21, to: 25, many: 12 },
  house: { row: 7, top: 8.6, from: 3, to: 33, door: 1.5 }, fountain: [18, 19.1], water: 0.5 } as const;
