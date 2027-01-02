import type { StoryName } from './relief/glass/story';
import type { Why } from './pointing';
import type { Prop } from './prop-patterns';
import type { Glazing, Hanging, Structure, StructureCut, StructureFinish, StructureLaid, StructureThing } from './structure-types';

// What a plan is asked for by, and what comes back. Plain values, both ways: whoever asks says what rooms there are,
// what each is for and what joins them; the plan says where every wall, corridor, door and stair of them lies, by the
// square. A square is one number, y * width + x.
export type Point = readonly [x: number, y: number];
// The left, the top, how many squares across and how many down.
export type Box = readonly [x: number, y: number, w: number, h: number];
// A side: 0 east, 1 south, 2 west, 3 north.
export type Side = 0 | 1 | 2 | 3;

// What the whole of it is made in: laid by masons, cut in the rock, or never made at all.
export type Made = 'built' | 'cut' | 'cave';
// What a room is for, in the words of whoever asks (UseBook).
export type RoomUse = string;
export type RoomShape = 'square' | 'cut' | 'round' | 'cross' | 'apse' | 'ell' | 'cave';
export type WayKind = 'passage' | 'arch' | 'door' | 'gate' | 'crawl' | 'steps';
export type Shut = 'hidden' | 'locked' | 'barred';
export type FixtureKind = 'pillar' | 'tomb' | 'bier' | 'altar' | 'statue' | 'brazier' | 'bench' | 'table' | 'stool'
  | 'bed' | 'shelf' | 'crate' | 'barrel' | 'urn' | 'fire' | 'throne' | 'rack' | 'anvil' | 'hearth' | 'rubble' | 'web'
  | 'roots' | 'spike' | 'mushroom' | 'bones' | 'chest';

export interface AskedPlace {
  id: string;
  // Its cell among the others, a column and a row: where it stands of them, and not how far off.
  at: Point;
  // How many columns and rows it takes, from that cell on, where it takes more than one; and how large a room it is.
  span?: Point; size?: 'closet' | 'room' | 'great' | 'vast';
  // The hints it is shaped and furnished by, each of which may be left out.
  use?: RoomUse; shape?: RoomShape; age?: Degree; wet?: Degree;
  // What the world has standing in it, drawn before anything else is.
  has?: readonly { id: string; kind: FixtureKind }[];
  // Not there from the first, and how late: 1 for what was hidden, more for what has been added since. What is later is
  // laid about all that is sooner, which is laid as if it were not there: so nothing tells of it, and nothing moves.
  later?: number;
}
export type Degree = 0 | 1 | 2 | 3;
export interface AskedWay { id: string; a: string; b: string; kind: WayKind; shut?: Shut; later?: number }
// A way off the plan: up or down, or out by a passage. side: which wall of its room it goes through, and size: how many
// squares broad it is and how long, where a stair is the other end of one that is there already.
export interface AskedLeaving {
  id: string; from: string; goes: 'up' | 'down' | 'out'; by: 'stair' | 'ladder' | 'passage'; later?: number;
  side?: Side; size?: Point;
}
export interface PlanAsked {
  // Whatever stays the same of it for ever: the same seed draws the same plan.
  seed: string;
  made: Made; age: Degree; wet: Degree;
  // The first is where it is come in by.
  places: readonly AskedPlace[]; ways: readonly AskedWay[]; leaving: readonly AskedLeaving[];
}

export interface PlanRoom {
  id: string; use: RoomUse; shape: RoomShape; at: Box; squares: number[];
  // The line of its wall, in squares; and the side its best thing is set against, away from its doors.
  outline: Point[]; head: Side;
  // What is cut out of the middle of it, a room that goes round something.
  hole?: readonly Point[];
  // What stands in it from its floor to the top of its walls, and is made as they are: each a shape.
  piers?: readonly (readonly Point[])[];
  // Where its floor stops short, with no wall about it, and what is under it is seen.
  wells?: readonly (readonly Point[])[];
  // What it is finished in, where that is not as the rest is.
  finish?: StructureFinish;
  // How high its own walls stand, where that is not as high as the rest: one that is looked over is under 1 (LowWalls).
  wall?: number;
}
// The squares a way goes over, the first in one room and the last in the other; and those where it goes over another.
// open: which side it goes on to, where what it comes to is not known and it is drawn no farther (PlanKnown).
// stopped: it comes to rock here, as nobody can go on along it: what is left at one end of a way.
export interface PlanWay { id: string; a: string; b: string; kind: WayKind; squares: number[]; over: number[];
  open?: Side; stopped?: true;
  // Where it goes through the walls, each stretch a shape (StructureWay): it is drawn there and nowhere else. toward:
  // of one that is cut short, which way it was going, a length of one.
  mouth?: readonly (readonly Point[])[]; toward?: Point }
// A door stands on the edge of a square, on the side it is said to be.
export interface PlanDoor { way: string; kind: 'arch' | 'door' | 'gate'; shut?: Shut; square: number; side: Side }
// A stair, or the mouth of a passage, off a room on a side; or, inside, a hole in its floor.
export interface PlanLeaving {
  id: string; room: string; goes: AskedLeaving['goes']; by: AskedLeaving['by']; at: Box; side: Side; inside?: true;
  // Why nobody can go by it now.
  shut?: Shut;
  dark?: true;
  // Of a stair down: something burns at its foot, and its last steps are seen by that.
  lit?: true;
  // Of a building told as a record: where it goes through the wall, and what hangs there.
  door?: PlanDoor['kind']; mouth?: readonly (readonly Point[])[];
}
// facing: the side it is turned to, away from what it stands against. of: what of the world's it is; nothing else is.
// room: none, where it stands outside.
// why: what it was set there for, where the floor was laid here and not told as a record.
export interface PlanFixture { kind: StructureThing; room?: string; at: Box; facing: Side; of?: string; prop?: Prop;
  why?: Why; cut?: StructureCut; laid?: StructureLaid; high?: number }
// A window of a room, in the middle of so much of its wall, on a side of it.
// stained: of many colours.
export interface PlanHanging { room: string; at: Point; side: Side; wide: number; high: number; cloth: Hanging }
export interface PlanWindow { room: string; at: Point; side: Side; wide: number; stained?: true;
  glazing?: Glazing; repeat?: number; tracery?: 'rose' | 'lancets'; shows?: StoryName }
// What a building is that was not laid in squares but told as a record (StructurePlan): what it is of, what land it
// stands in, and what lies on its floors.
export type PlanShapes = Pick<Structure,
  'theme' | 'land' | 'wall' | 'thick' | 'foot' | 'piers' | 'monoliths' | 'tiers' | 'marks' | 'worn' | 'breaches'
  | 'yards' | 'trees' | 'spans' | 'views'> & {
  // The rooms that have the sky over them.
  sky?: readonly (readonly Point[])[];
  // The windows of a house, which are worked out from it (StructureWindows).
  windows?: readonly PlanWindow[];
  hangings?: readonly PlanHanging[];
  // The ways out of it that its land is seen by, each where it opens and to which side: those alone, while there is
  // more of the building to come to than is known (PlanKnown).
  seen?: readonly { at: Point; side: Side }[];
  // And how far about every room that is known: so near that it comes to no other.
  near?: number;
  // It is a storey over another: where it has neither floor nor wall there is nothing, and not rock.
  aloft?: true;
  // And of a town built up in storeys, where each of them is so, the ground's too, and all of it is under the sky.
  town?: true;
  // It is told from a corner of its own, FloorPlan.from, and all its stone with it.
  framed?: true };
export interface FloorPlan {
  width: number; height: number; made: Made;
  rooms: PlanRoom[]; ways: PlanWay[]; doors: PlanDoor[]; leaving: PlanLeaving[]; fixtures: PlanFixture[];
  // How the floor lies on each square (Lying), nothing where it is rock.
  floor: Lying[];
  // The corner of the plan that stays where it is, whatever is added to it: every square is told from it.
  from: Point;
  // Only of one told as a record.
  shapes?: PlanShapes;
}
export type Lying = '' | 'whole' | 'worn' | 'cracked' | 'missing' | 'water';
