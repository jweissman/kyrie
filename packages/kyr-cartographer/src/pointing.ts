import type { Box, Point } from './plan-types';

// Why a thing stands in its room: for what the room is used for, or for its age; because the world has it there; or
// because the record of the building says so. how: where in the room it was set, as a use of a room tells it (Piece).
export interface Why { by: 'use' | 'age' | 'world' | 'record'; how?: string }

// Something on a drawn floor that can be pointed at, as a plain value, with no words in it for a player. name: its own,
// the same however often the floor is laid, and whatever is found or added elsewhere on it. kind: a thing's kind, a
// room's use, or what sort of door, stair or way it is. of: the world's own name for it, where it is the world's.
// room: which it is in; none for what stands outside, or for a room itself.
export interface Pointed {
  name: string; what: 'thing' | 'pier' | 'door' | 'stair' | 'way' | 'room'; kind: string; room?: string; of?: string;
  // Its squares on the floor; and the shape of it as it stands in the picture, its height and all, in squares.
  at: Box; outline: readonly Point[];
  // Disjoint parts and the air between them. The outer line still measures the whole thing.
  paths?: readonly (readonly Point[])[];
  // Of what stands: how high, in squares. Of what is over the floor as well: the outline of that, as it is seen.
  high?: number; crown?: readonly Point[];
  // Of a room, where its floor stops short.
  holes?: readonly (readonly Point[])[];
  why?: Why;
}

// What is at a point of a drawn floor, of all there is on it to be pointed at, the nearest told first (PointedAt). It
// needs neither the plan nor the picture, so that a page that has the list need load nothing else of the drawer.
export class Pointing {
  // beneath: whether what is over the floor is seen through, as it is by whoever stands under it; where that is not
  // said, it is.
  static at(all: readonly Pointed[], [x, y]: Point, beneath = true): Pointed | undefined {
    const over = beneath ? undefined : all.find(({ crown }) => crown && this.within(crown, x, y));
    return over ?? all.find(({ outline, paths, holes }) => (paths
      ? paths.reduce((inIt, line) => inIt !== this.within(line, x, y), false) : this.within(outline, x, y))
      && !holes?.some(line => this.within(line, x, y)));
  }
  private static within(line: readonly Point[], x: number, y: number): boolean {
    let inside = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, ay] = line[j]!, [bx, by] = line[i]!;
      if (ay <= y !== by <= y && (bx - ax) * (y - ay) / (by - ay) + ax > x) { inside = !inside; }
    }
    return inside;
  }
}
