import type { Point, Pointed } from 'kyr-cartographer';

// high: how many squares high it stands, where it does.
export type Standing = Pointed & { high?: number };
// An arena as scripts/arenas/tiles.ts writes it: its picture's corner and size in squares; the points to a square it is
// kept at, the fewest first, each half the next; how many points of it a tile is, each way, and how many more it has
// on every side, by which it lies over the next; and all that can be pointed at in it, the nearest first.
// step: where a body is stopped, in runs over the whole of its squares, so many points to each (fine).
export interface Arena {
  key: string; kind: string; name: string; asks: string;
  box: [number, number, number, number]; picture: { units: number[]; tile: number; over: number }; pointed?: Standing[];
  start: { at: Point }; wide: number; tall: number; fine: number; step: number[];
}
