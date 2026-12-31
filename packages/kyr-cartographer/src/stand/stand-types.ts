import type { Box, Point } from '../plan-types';

// A room to be stood up with others, as the stand needs it: how long and how wide it is, the longer first; and what
// sort of ground or room it is.
export interface StandRoom {
  id: string; size: Point;
  // Open to the sky; round, or with a round end; or a walk, that one goes along to come to other rooms.
  open?: true; round?: true; apse?: true; walk?: true;
  // How many squares of its length each way out of it needs, where others are in a row along it.
  per?: number;
  // The strong place of a castle, that all the rest is before: every ward on the way to it has a wall about it.
  keep?: true;
  // Of a town: a street or a square, that is gone along from the gate; or a lane, that goes off from one and has a
  // quarter to itself.
  town?: 'street' | 'lane';
}
export interface StandWay { id: string; a: string; b: string; hidden?: true }
// A way as it stands: its squares, the first in the one room and the last in the other.
export interface Lane { way: StandWay; squares: readonly Point[] }

// A door between two rooms of a block: the square of wall it is in, and those after it where the wall is thicker than
// one; from: which of the two it is come to from.
export interface BlockDoor { way: StandWay; at: Point; from: string; more?: readonly Point[] }
// Rooms that stand up together, as those about a cloister do: where each is from the corner of them all. The first is
// the one they are come to by.
export interface Block {
  first: string; size: Point; at: ReadonlyMap<string, Box>; doors: readonly BlockDoor[];
  // Ground among them that is kept open, and is no room.
  yards?: readonly Box[];
  // Of what is come in by first: how far down the page anything else may come.
  front?: number;
  // Ground with a wall about it: what is no room in it is a yard, though nothing shuts it in.
  walled?: readonly Box[];
}
