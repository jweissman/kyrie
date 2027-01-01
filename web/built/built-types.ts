import type { Point } from 'kyr-cartographer';

export type BuiltStuff = 'ashlar' | 'rubble' | 'brick' | 'timber' | 'plaster' | 'marble' | 'slate' | 'tile' | 'thatch'
  | 'lead' | 'copper' | 'cobble' | 'earth' | 'grass' | 'gravel' | 'boards';
export type BuiltRoof = 'flat' | 'gable' | 'hip' | 'mansard' | 'cone' | 'spire' | 'dome' | 'battlement' | 'none';
export type BuiltWindows = 'none' | 'slits' | 'small' | 'tall' | 'great';
// One mass of a building, standing on the ground or on another: a wing, a tower, a porch. foot: where it begins, high:
// how high its walls are, and rise: its roof over them, all in squares; along: the way its ridge runs, in turns of the
// compass from east. storeys: how many rows of windows it has.
export interface BuiltMass { outline: readonly Point[]; foot: number; high: number; rise: number; roof: BuiltRoof;
  along?: number; walls: BuiltStuff; covered: BuiltStuff; storeys: number; windows: BuiltWindows }
