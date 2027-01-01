import type { Prop } from './prop-patterns';
import type { FixtureKind, Made, RoomShape } from './plan-types';
import type { StructureLaid, StructureThing } from './structure-types';

// How a thing is set in a room: against its head; standing before it, or on both sides of what does; in the middle; at
// the four corners; in two rows along its sides, against the wall or a step off it, or along its middle; here and there
// against a wall; or anywhere.
export type Setting = 'head' | 'before' | 'flank' | 'middle' | 'corners' | 'ranks' | 'rows' | 'pews' | 'walls' | 'strewn';
// across, along: how many squares it takes, as it stands with its back to the wall; n: how many, where not as many as
// there is room for; odds: that there are any; clear: space to sit about it, or to stand in front of it at a wall.
export interface Piece { kind: StructureThing; how: Setting; across?: number; along?: number; n?: number; odds?: number;
  clear?: true; prop?: Prop; laid?: StructureLaid }
type Size = readonly [least: number, most: number];
// What a use of a room makes of it: how long and how wide it is, what shapes it may have, and what stands in it, the
// first thing first. floods: it was made to hold water, all but a walk about the edge.
export interface Use { long: Size; short: Size; shapes: Readonly<Record<Made, readonly RoomShape[]>>;
  pieces: readonly Piece[]; floods?: true }

// All that a setting has to say of its rooms, handed over by whoever asks for a floor: the drawer has no use of its
// own, and knows none by its name but plain, which is that of a room nothing is said of.
export interface UseBook {
  uses: Readonly<Record<string, Use>> & { plain: Use };
  // What stands in a cave where masons would have set another thing.
  rough?: Partial<Record<StructureThing, FixtureKind>>;
  // What is left lying about in any room, whatever it was for, by how old and how wet it is.
  left?: (made: Made, age: number, wet: number) => readonly Piece[];
}
export class UseBooks {
  static of({ uses }: UseBook, use = 'plain'): Use {
    const own = uses[use];
    if (!own) { throw new Error(`Nothing says what a room is that is for ${use}`); }
    return own;
  }
}
