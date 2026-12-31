import type { Point } from 'kyr-cartographer';

// A thing or a room of a drawn floor, as the drawer names it (OR-14140): its name its own however often the floor is
// laid; what it is; and its outline as it stands in the picture, in squares. A room may have holes, where its floor
// stops. why: how it came to be set there. No words for a player (ArenaWords says those).
export interface Pointed {
  name: string; what: 'thing' | 'pier' | 'door' | 'stair' | 'way' | 'room'; kind: string; room?: string; of?: string;
  at: [number, number, number, number]; outline: Point[]; holes?: Point[][];
  why?: { by: 'use' | 'age' | 'world' | 'record'; how?: string };
}
// An arena as scripts/arenas/tiles.ts writes it: its picture's corner and size in squares; the points to a square it is
// kept at, the fewest first, each half the next; how many points of it a tile is, each way, and how many more it has
// on every side, by which it lies over the next; and all that can be pointed at in it, the nearest first.
export interface Arena {
  key: string; kind: string; name: string; asks: string;
  box: [number, number, number, number]; picture: { units: number[]; tile: number; over: number }; pointed?: Pointed[];
}
