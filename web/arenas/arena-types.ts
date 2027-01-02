import type { Point, Pointed, StructureMass, GroundTold } from 'kyr-cartographer';

// high: how many squares high it stands, where it does. of: the way it is, where it is one.
export type Standing = Pointed & { high?: number; of?: string };
export type Box = readonly [left: number, top: number, wide: number, tall: number];
// A way in and out: where whoever comes in by it stands, and the side they face, 0 east, 1 south, 2 west, 3 north; the
// ground that takes whoever comes onto it (through) to a way of another arena (to); or shut, where it leads nowhere.
export interface WayTo { arena: string; way: string }
export interface Way { id: string; at: Point; facing: number; wide?: true; through?: Box; to?: WayTo; shut?: string;
  // It is a stair up.
  up?: true;
  // It is a stair in the floor itself: on which squares, and the side that it goes to.
  steps?: { at: Box; side: 0 | 1 | 2 | 3 };
  // What it is or leads to, and what is said of it (src/world/way-words.ts).
  told?: { title: string; says?: string; nobody?: string };
  // Of one that opens to whoever carries a thing: what that is called, and what it says to them.
  key?: string; opens?: { title: string; says?: string } }
// Something that stands on the floor and is no part of it. turn: in sixteenths, clockwise, from how it is first
// pictured; foot: how far across and down that is, or how far the edge of a round one is from its middle; of: what it
// is made of; weight: in pounds.
export interface Loose { name: string; kind: string; at: Point; turn: number; foot: Point | number; high: number;
  of: string; weight: number; cluster?: { feet: readonly Point[]; radius: number } }
// A strip of pictures, one to a turn and its shadow under each: the size of one, where the middle of its foot is in it,
// and how many of its points there are to a square.
export interface Strip { file: string; size: readonly [number, number]; unit: number; foot: readonly [number, number];
  turns: number; paths?: readonly (readonly (readonly Point[])[])[] }
export interface Piece extends Strip { lies: Point; high: number; weight: number;
  from?: readonly [number, number, number]; spill?: true }
// lit: the same with its light in it, of a thing that has one.
export interface LooseKind extends Strip { broken?: readonly Piece[]; lit?: Strip; spilled?: Strip }
// What burns: how far its coals go from their middle and how high they are, and how strong its light is and how far it
// goes. Still water: its edge; what of it the near side of its rim does not hide; and how deep it is.
export interface Fire { name: string; kind: string; at: Point; wide: number; high: number; bright: number;
  reach: number }
export interface Pool { name: string; at: readonly Point[]; seen: readonly Point[]; deep: number }
// What a thing holds: whole sentences, in their order; and the books whose spines can be read.
export interface Held { title: string; says: readonly string[]; books?: readonly { title: string; note?: string }[] }
// Something that is taken by hand from one thing and given at another (DR-689): which thing, by its name; where on that
// it lies, in squares; what it is called; and what is said of it there before and after, and the word for doing it.
// within: of a flame, the rooms that it lives in; wakes: the calling whose crystal wakes at it (src/world/errands.ts).
export interface Errand { id: string; does: 'takes' | 'gives'; thing: string; at: Point; title: string; says: string;
  verb: string; after: readonly string[]; within?: readonly string[]; wakes?: string }
// A hole in a wall, by its name, and where its mouth is: what is said of it open, and stopped by something loose that
// stands before it, and then of that (src/world/holes.ts).
export interface Hole { thing: string; at: Point; title: string; says: string; stopped: string; by: string }
// A gate as it stands open, laid over its picture for whoever has what opens it (key); or what has been lit, once that
// has been given there (fire), with the light it throws.
export interface Open { key: string; piece: Single; fire?: Fire }
// Where birds come down: its middle, how far about that they are, and how many sleep there at first.
export interface Roost { at: Point; reach: number; many: number }
// A crystal that makes whoever takes it somebody (DR-691). name: as it is pointed at. of: the class it is for; cut:
// which of the pictures it is (gem- and this, among the kinds); reach: how far its foot goes from its middle.
export interface Crystal { name: string; of: string; cut: string; at: Point; reach: number }
// What hangs over the floor: the floor that is beneath it, by its line; and its layers, the lowest first, each in the
// tiles that have anything on them. piece: of one small enough to be one picture, as an arch is: where that lies, in
// squares, and its file at each size.
export interface Overhead { of: string; beneath: readonly Point[];
  layers?: readonly { path: string; tiles: readonly string[] }[]; piece?: Single }
export interface Single { box: Box; path: string; units: readonly number[] }
// The floor at the foot of a stair of it: which arena that is; its picture, bare where this one's floor hides it, and
// where that lies here; its rooms and ways, as they lie here; and which of them the stair comes down in.
export interface Below { arena: string; path: string; box: Box;
  rooms: readonly { name: string; line: readonly Point[] }[]; foot: string }
// A stair from one storey to the next: the squares it stands on, the same on both; which side it goes up to (0 is the
// east, and on by the south); and from how high to how high. id: the way that it is, on both.
export interface Flight { id: string; at: Box; up: 0 | 1 | 2 | 3; from: number; to: number }
// The building of several storeys that a place is one of: how high its own floor is, and all of them, the lowest first,
// with the arena that each is; what stands there that nobody goes into; and the stairs between them.
export interface Storeyed { up: number; all: readonly { arena: string; floor: number; up: number }[];
  solids?: { of: string; at: Point; across?: number; seen?: Box; ahead?: number; over?: readonly StructureMass[];
    under?: readonly string[]; opens?: number; wet?: true };
  // ground: how high it is everywhere, where it rises and falls (GroundHeights). beside: no part of one storey is over
  // another, and a fight is had on all of them (HallJoined).
  beside?: true;
  masses?: readonly StructureMass[]; stairs?: readonly Flight[]; ground?: GroundTold }
// tiles: those there are, where there is nothing on the rest.
export interface Kept { units: number[]; tile: number; over: number; tiles?: readonly string[] }
// A place for somebody to stand, by name (src/topology/arenas); and somebody who stands at one (Arena.people). looks:
// the name that their clothes go by, and which of those of that name they are (Peoples.crowd). row: that by which
// they are spoken with, if they can be.
export interface Stand { id: string; at: Point; facing: number }
export interface Somebody { id: string; name: string; note?: string; stand: string; looks: readonly [string, number];
  row?: string }
// Somebody who goes along with whoever is walked; and of an arena, plays: which of them it is that is walked instead.
// stand: where they were as they joined, if it was here.
export interface Along { id: string; name: string; looks: readonly [string, number]; stand?: string }
// A thing of a life that is walked: what it is called and said to be there, and the rows that it answers to.
export interface Something { id: string; name: string; says: readonly string[];
  rows: readonly { row: string; label: string }[] }
// An arena as scripts/arenas/tiles.ts writes it: its picture's corner and size in squares; the points to a square it is
// kept at, the fewest first, each half the next; how many points of it a tile is, each way, and how many more it has
// on every side, by which it lies over the next; and all that can be pointed at in it, the nearest first.
// step: where a body is stopped, in runs over the whole of its squares, so many points to each (fine); bolt: where what
// is loosed is, told of a place of solids with water in it (wet) alone.
export interface Arena {
  key: string; kind: string; name: string; asks: string;
  box: Box; picture: Kept; pointed?: Standing[];
  spawns?: readonly Way[]; loose?: readonly Loose[]; kinds?: Readonly<Record<string, LooseKind>>;
  fires?: readonly Fire[]; water?: readonly Pool[];
  // The edges that whoever is thrown over is gone by, and how far down it is there.
  brinks?: readonly { at: Box; deep: number }[];
  throws?: number;
  overhead?: readonly Overhead[]; below?: Below; storeyed?: Storeyed; crystals?: readonly Crystal[];
  // held: what the shelves, the crates and the tombs hold, by the name of each (src/world/contents.ts).
  held?: Readonly<Record<string, Held>>;
  errands?: readonly Errand[]; holes?: readonly Hole[]; opened?: readonly Open[]; roosts?: readonly Roost[];
  // It is not among those offered by name until it has been come to.
  later?: true;
  // rats: how many it has. wakes: where one who falls there wakes, if not where one comes in.
  rats?: number; wakes?: WayTo;
  // people: whoever is there now besides who plays, told from outside (ArenaLife).
  stands?: readonly Stand[]; people?: readonly Somebody[]; along?: readonly Along[]; plays?: string;
  // things: what a life has there, by their names in the record; abroad: how what stands out of doors stands.
  things?: readonly Something[]; abroad?: Readonly<Record<string, string>>;
  // parts: the places of a life that are parts of it; whoever is in none is in the one that it is all of.
  parts?: readonly { id: string; at: Box }[];
  start: { at: Point }; wide: number; tall: number; fine: number; step: readonly number[];
  bolt?: readonly number[];
}
