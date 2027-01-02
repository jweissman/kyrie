import type { Trace } from './traces';
import type { RegionalPiece } from './traditions';
import type { StreetPiece } from './street';
import type { TownPiece } from './town';
import type { HarbourPiece } from './harbour';
import type { Landform, WildPlant } from './landscapes';
import type { Motif, Prop } from './prop-patterns';
import type { StoryName } from './relief/glass/story';
import type { GreatTree } from './tree/tree-grown';
import type { Box, FixtureKind, Made, Point, RoomUse, Side, WayKind } from './plan-types';

// A whole building as one record (DR-665): its rooms, the ways between them, what lies on its floors and what stands in
// them, in a frame of its own. The plan is drawn from it and the world's places and ways are made from it, so that
// neither can say what the other does not. Its measures are its own drawing's, in squares, and say nothing of where in
// a world it stands. What can be worked out (a room's squares, how worn a floor is) is not written.
export type StructureTheme = 'manor' | 'works' | 'palace' | 'garden' | 'dusk' | 'night' | 'mossed' | 'sandstone' | 'ice'
  | 'basalt' | 'coral' | 'temple' | 'arena' | 'dungeon' | 'institute' | 'arcology';
export type StructureLand = 'under' | 'forest' | 'desert' | 'snow' | 'ash' | 'shore';
export type StructureUse = RoomUse;
// What a room is finished in, where that is not as the rest of its building is: dressed stone, pale and high; boards;
// limewash over scrubbed flags; red tiles; a pattern of two stones; small setts; or rough stone with little light.
export type StructureFinish = 'fair' | 'boards' | 'lime' | 'tiles' | 'paving' | 'setts' | 'rough';
export interface Structure {
  id: string;
  // What it is ("manor"), and the one rule it is made by ("line of state").
  kind: string; principle: string;
  land: StructureLand; theme: StructureTheme; made: Made;
  // How many squares across and down; and, where they are not the drawing's own, how high its walls stand, how thick
  // they are, and how far its foot goes down.
  size: Point; wall?: number; thick?: number; foot?: number;
  // Where the corner that everything in it was first told from now is, when something is built on to the north or the
  // west of it: its stone lies as it lay.
  from?: Point;
  // Of one with a storey over another, where each of them has its floor, in squares over the ground. What is under a
  // storey is no part of its picture, and is seen past its edges.
  storeys?: readonly { floor: number; up: number }[];
  // The buildings of it that nobody goes into, each told once for every storey that it passes.
  masses?: readonly StructureMass[];
  // How high the piers in its rooms stand, where that is not as high as its walls.
  piers?: number;
  // Each of those is one great stone as it was found, and not built up in courses.
  monoliths?: true;
  // Very great trees, each grown and not set down as a thing is: its trunk and its roots come up through the floor, and
  // its crown is over all that is beneath it, painted apart (Overhead).
  trees?: readonly GreatTree[];
  // Stone that is carried over its floors from pier to pier, painted apart as a crown is.
  spans?: readonly StructureSpan[];
  // Where the land falls away to the south of a gate that is shut, and a town is seen far below: the middle of the
  // gate, and how wide the road is.
  views?: readonly { at: Point; wide: number }[];
  // Raised ground, each stretch of it lifted so far.
  tiers?: readonly { outline: readonly Point[]; lift: number }[];
  rooms: readonly StructureRoom[]; ways: readonly StructureWay[];
  marks: readonly StructureMark[]; fixtures: readonly StructureFixture[];
  // What an event has left of it: how worn it is, of one; and the holes in its walls, each of which a way goes through
  // or something fills.
  worn?: number; breaches?: readonly (readonly Point[])[];
  // Open ground among its rooms that is no room: nobody goes there, and it is seen from those that stand by it.
  yards?: readonly StructureYard[];
}
// An arch between the middles of two piers, as wide as they are, or the walk over a gate. foot: how high it begins;
// rise: how much higher its crown is; over: the stone on that; parapet: how high a low wall is along either edge of
// it; lit: there is a window in that stone, with a light behind it; ends: how far along it the stone goes that it rests
// on, where that is not as far as it is wide; roof: of a room that stands on it, from corner to corner: how high its
// walls are, under a flat roof with a low wall about it; grate: how high the teeth of a gate hang over the road that is
// drawn up into it. One with either goes from left to right. floor: the floor that it carries, where that is not the
// first over the ground: what is walked there is that floor's own room.
export interface StructureSpan { from: Point; to: Point; wide: number; foot: number; rise: number; over: number;
  parapet?: number; lit?: true; ends?: number;
  roof?: { from: Point; to: Point; high: number }; grate?: number; floor?: number }
// A building that is only seen from without. outline: its foot, every corner of it square, with no floor of a room
// inside it on any storey that it passes. from, to: how high it begins and where its eaves are, in squares over the
// ground. along: which way its ridge goes, 0 across the page and 1 down it: by its longer side, where it is not said.
// stuff: what its walls are made of; cover: and its roof. doors: where each is in its wall, and on which floor.
// ground: it is the ground itself, cut down to a floor under it, with no window and no roof. blind: it is only a wall
// or a pier, with no window, and its top is of what it is made of.
export interface StructureMass { id: string; outline: readonly Point[]; from: number; to: number;
  roof: 'gable' | 'hip' | 'flat' | 'spire'; along?: 0 | 1; stuff: 'stone' | 'timber' | 'plaster' | 'brick';
  cover?: 'tile' | 'slate' | 'lead'; doors?: readonly { at: Point; floor: number }[];
  ground?: true; blind?: true }
export interface StructureYard { outline: readonly Point[]; by: readonly string[] }
export interface Hanging {
  cut: 'banner' | 'pennants' | 'drape';
  colour: readonly [number, number, number];
  devices: readonly [Motif, Motif];
}
export type Glazing = 'quarries' | 'arbour' | 'astrolabe' | 'lattice' | 'shutters';
export interface StructureRoom {
  glazing?: Glazing;
  hanging?: Hanging;
  // The author's word for it (drawing_room), and what it is called ("the drawing-room").
  id: string; name: string;
  // What it and those like it are each called, where there are several of a kind: "the cell", of the third cell.
  alike?: string;
  // What it was built for, and what it is for now, where that is another thing.
  was: StructureUse; use?: StructureUse;
  // Which floor it is on, where there is more than one: 0 is the ground, 1 is over it, -1 is under it.
  floor?: number;
  // hole: what is cut out of the middle of it; piers: what stands in it from the floor up, made as its walls are.
  outline: readonly Point[]; hole?: readonly Point[]; piers?: readonly (readonly Point[])[];
  // Where it has no floor, and no wall about that: the land is seen there, lower than it is, and a bolt goes over.
  wells?: readonly (readonly Point[])[];
  finish?: StructureFinish;
  // Of a room of fair stone that has one window and no more, in the middle of the wall at its head: the story in that.
  window?: StoryName;
  // It has no roof, and is lit by the night.
  sky?: true;
  // How high its own walls stand, where that is not as high as the building's: a walk has a low one on either hand.
  wall?: number;
}
export interface StructureWay {
  id: string; name: string;
  // The two rooms it joins; with one, it goes out of the building.
  a: string; b?: string;
  kind: WayKind;
  // Where it opens, each stretch of it a shape across a wall. A plain door has one; a way with a bend has one for each
  // leg; a stair between floors drawn side by side has one on each. The first touches a, and the last touches b.
  mouth: readonly (readonly Point[])[];
  // Why it cannot be gone through as the building is found; open, where nothing is said. seen: what is noticed of one
  // that is hidden, once it is found.
  state?: 'locked' | 'barred' | 'hidden' | 'fallen'; seen?: string;
  // Of a stair in the floor of a room, and not in its wall: the side it goes down to. Its mouth is where it is on each
  // floor, the upper first.
  down?: Side;
  // Of that: something burns at its foot, and its last steps are seen by it.
  lit?: true;
  // Of an open way out of the building: it is seen going off into the dark.
  dark?: true;
}
// What lies on the ground: what it is, and not its colour. Each lies over those told before it. tone: which of its
// kind; of steps, the side they go up to. ground: the land the building stands in, with no floor laid on it; slabs,
// setts: its own stone, cut larger than the rest or smaller. line: along its points, not over what they enclose; wide:
// how wide a line, in squares. floor: which floor it lies on, where that is not the one at the ground.
export interface StructureMark {
  at: readonly Point[]; lies: 'inlay' | 'carpet' | 'tile' | 'water' | 'lava' | 'ice' | 'grass' | 'planks' | 'steps'
    | 'path' | 'earth' | 'ground' | 'slabs' | 'setts' | 'bed' | Trace;
  // through: how much of the floor under it is seen, of one, where that is more than a little.
  tone?: number; line?: true; wide?: number; through?: number; floor?: number;
}
// What only a building kept as a record has standing in it or about it: what grows; what a house has, and what a
// workshop; and what is a sight in itself.
export type StructureThing = FixtureKind | RegionalPiece | StreetPiece | TownPiece | HarbourPiece | Landform | WildPlant
  | 'chair' | 'armour' | 'wayside'
  | 'worktable' | 'inlay' | 'effigy' | 'canopy' | 'instrument' | 'shrinework' | 'find'
  | 'pew' | 'highaltar' | 'kneeler' | 'graveslab' | 'candlestand' | 'oillamp' | 'litlamp'
  | 'coldoven' | 'rathole' | 'spilt' | 'drain'
  | 'tree' | 'cypress' | 'plant' | 'fir' | 'palm' | 'blossom' | 'willow' | 'oldtree'
  | 'handrail' | 'hedge' | 'flowers' | 'lily' | 'koi' | 'rock' | 'fountain'
  | 'piano' | 'billiard' | 'sofa' | 'greatbed' | 'books' | 'candles' | 'lantern' | 'panel' | 'console' | 'tank'
  | 'millstone' | 'sacks' | 'hay' | 'manger' | 'trough' | 'nestboxes' | 'handcart' | 'waterwheel' | 'logs' | 'sawbench'
  | 'bellows' | 'grindstone' | 'quintain' | 'shields' | 'well' | 'breadoven' | 'kneadingboard' | 'washstand'
  | 'skep' | 'herbbed' | 'dryingrack' | 'alembic' | 'phials' | 'lectern' | 'writingdesk' | 'scrollrack'
  | 'printingpress' | 'telescope' | 'sundial' | 'font' | 'vestments'
  | 'fruitstall' | 'silkstall' | 'spicestall' | 'balance' | 'spinningwheel' | 'windlass'
  | 'counter' | 'pilgrimcot' | 'foldingscreen' | 'audiencechair' | 'reliquary'
  | 'windowseat' | 'dropcounter' | 'settle' | 'daybed' | 'foldingbench' | 'cedartub' | 'laver' | 'ewer'
  | 'turbine' | 'machine' | 'pipe' | 'cage' | 'coffin'
  | 'greatthrone' | 'sunthrone' | 'idol' | 'figure' | 'obelisk' | 'crystal' | 'iceform' | 'fallen' | 'bell' | 'jar' | 'orrery' | 'greatfire' | 'gem' | 'basin';
// How a great stone set up on a foot is cut (Cuts).
export type StructureCut = 'spire' | 'block' | 'blades' | 'lozenge' | 'fan' | 'thicket' | 'round' | 'hourglass';
// What a long table is in use for (TableLaid); or a shelf, where it holds crocks and no books.
export type StructureLaid = 'chart' | 'letter' | 'volumes' | 'game' | 'loaves' | 'roots' | 'cups' | 'crocks'
  | 'proofs' | 'stitching' | 'remedies';
// room: none, where it stands outside on the land. cut: of a gem. laid: of a table or a shelf. high:
// how high it stands, in squares, in a place that is made of solids, where each is as high as it is.
export interface StructureFixture { id?: string; high?: number; kind: StructureThing; room?: string; at: Box;
  facing: Side;
  cut?: StructureCut; prop?: Prop; laid?: StructureLaid }
