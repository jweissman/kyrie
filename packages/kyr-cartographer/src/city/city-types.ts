import type { Point } from '../plan-types';

// A city as plain values (DR-713): made from a key by whoever plans it, and drawn by whoever draws it, who makes up
// nothing. Lengths and heights are in squares, as a floor's are; a line or an outline is told by its corners, in order.
export type Line = readonly Point[];
// What made a thing: the name of a pattern of the catalogue, and the ids of what it was made from (a street cut its
// plots, a plot its house).
export interface MadeBy { pattern: string; from: readonly string[] }
export interface CityThing { id: string; by: MadeBy }

// The ground's heights above the river, at the corners of a coarse net: across, and then down.
export interface CityGround { step: number; across: number; heights: readonly number[] }
export interface CityWater extends CityThing { kind: 'river' | 'canal' | 'basin' | 'ditch'; outline: Line }
export interface CityBridge extends CityThing { line: Line; wide: number; high: number; arches: number;
  housed: boolean }
export interface CityWay extends CityThing { kind: 'road' | 'street' | 'lane' | 'stair' | 'quay' | 'wall-walk';
  line: Line; wide: number; paved: CityStuff }
export interface CityWall extends CityThing { line: Line; high: number; thick: number }
// An open place: a market, a court, a garden, a yard.
export interface CityOpen extends CityThing { kind: string; outline: Line; paved: CityStuff }
// A quarter: what is done there, and what of the air is its own.
export interface CityQuarter extends CityThing { name: string; kind: string; outline: Line;
  air: Partial<Record<'smoke' | 'ash' | 'fog' | 'leaves' | 'sparks', number>> }

export type CityStuff = 'ashlar' | 'rubble' | 'brick' | 'timber' | 'plaster' | 'marble' | 'slate' | 'tile' | 'thatch'
  | 'lead' | 'copper' | 'cobble' | 'earth' | 'grass' | 'gravel' | 'boards';
export type CityRoof = 'flat' | 'gable' | 'hip' | 'mansard' | 'cone' | 'spire' | 'dome' | 'battlement' | 'none';
// One mass of a building, standing on the ground or on another: a wing, a tower, a porch, a lantern on a dome. Foot is
// where it begins above the ground, high its walls, and rise its roof over them; along is the way its ridge runs, in
// turns of the compass from east.
export interface CityMass { outline: Line; foot: number; high: number; rise: number; roof: CityRoof; along?: number;
  walls: CityStuff; covered: CityStuff; storeys: number; windows: 'none' | 'slits' | 'small' | 'tall' | 'great';
  buttressed?: true }
// Plan: the id of a floor that is gone into here, where one is drawn; its roofs thin for whoever is beneath them.
export interface CityBuilding extends CityThing { quarter: string; kind: string; name?: string;
  masses: readonly CityMass[];
  doors: readonly { at: Point; to: string }[];
  chimneys: readonly { at: Point; high: number; smokes: boolean }[];
  plan?: string }
export interface CityGrown extends CityThing { kind: 'tree' | 'poplar' | 'orchard' | 'hedge' | 'vine'; at: Point;
  wide: number; high: number }
// What stands out of doors and is no building: a stall, a statue, a boat, a crane, a cart, a lamp.
export interface CityStood extends CityThing { kind: string; at: Point; turned: number; wide: number }

export interface City { key: string; size: readonly [number, number]; ground: CityGround; water: readonly CityWater[];
  bridges: readonly CityBridge[]; ways: readonly CityWay[]; walls: readonly CityWall[]; opens: readonly CityOpen[];
  quarters: readonly CityQuarter[]; buildings: readonly CityBuilding[]; grown: readonly CityGrown[];
  stood: readonly CityStood[] }
