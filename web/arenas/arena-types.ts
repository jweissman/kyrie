import type { Point, Pointed } from 'kyr-cartographer';

// high: how many squares high it stands, where it does. of: the way it is, where it is one.
export type Standing = Pointed & { high?: number; of?: string };
export type Box = readonly [left: number, top: number, wide: number, tall: number];
// A way in and out: where whoever comes in by it stands, and the side they face, 0 east, 1 south, 2 west, 3 north; the
// ground that takes whoever comes onto it (through) to a way of another arena (to); or shut, where it leads nowhere.
export interface WayTo { arena: string; way: string }
export interface Way { id: string; at: Point; facing: number; wide?: true; through?: Box; to?: WayTo; shut?: string;
  // It is a stair up.
  up?: true;
  // What it is or leads to, and what is said of it (src/world/way-words.ts).
  told?: { title: string; says?: string };
  // Of one that opens to whoever carries a thing: what that is called, and what it says to them.
  key?: string; opens?: { title: string; says?: string } }
// Something that stands on the floor and is no part of it. turn: in sixteenths, clockwise, from how it is first
// pictured; foot: how far across and down that is, or how far the edge of a round one is from its middle; of: what it
// is made of; weight: in pounds.
export interface Loose { name: string; kind: string; at: Point; turn: number; foot: Point | number; high: number;
  of: string; weight: number }
// A strip of pictures, one to a turn and its shadow under each: the size of one, where the middle of its foot is in it,
// and how many of its points there are to a square.
export interface Strip { file: string; size: readonly [number, number]; unit: number; foot: readonly [number, number];
  turns: number }
export interface Piece extends Strip { lies: Point; high: number; weight: number }
// lit: the same with its light in it, of a thing that has one.
export interface LooseKind extends Strip { broken?: readonly Piece[]; lit?: Strip }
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
// Somebody who stands there (src/world/messenger.ts): where, and which way they face at their work; what they wear, by
// a name; what is seen of them, and what they say; the same once they have had their letter; and how the hall is come
// to from there, and whoever there is a shorter way to than by it.
export interface Person { id: string; name: string; room: string; at: Point; facing: number; wears: string;
  about: string; says: string; after?: string; out?: string; near?: Readonly<Record<string, string>> }
// A letter, whose hand it is had from and whose it is given into: what is on its cover, the way to whoever it is for
// from the hall, and what they say on reading it. And all that the king's messenger carries, where that begins and
// ends, and what anybody says before the first is had (first).
export interface Letter { id: string; from: string; to: string; cover: string; way: string; answer: readonly string[] }
export interface Messenger { begins: { place: string; before: string }; first: string; letters: readonly Letter[];
  ends: { place: string; way: string; title: string; says: string } }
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
// tiles: those there are, where there is nothing on the rest.
export interface Kept { units: number[]; tile: number; over: number; tiles?: readonly string[] }
// An arena as scripts/arenas/tiles.ts writes it: its picture's corner and size in squares; the points to a square it is
// kept at, the fewest first, each half the next; how many points of it a tile is, each way, and how many more it has
// on every side, by which it lies over the next; and all that can be pointed at in it, the nearest first.
// step: where a body is stopped, in runs over the whole of its squares, so many points to each (fine).
export interface Arena {
  key: string; kind: string; name: string; asks: string;
  box: [number, number, number, number]; picture: Kept; pointed?: Standing[];
  spawns?: readonly Way[]; loose?: readonly Loose[]; kinds?: Readonly<Record<string, LooseKind>>;
  fires?: readonly Fire[]; water?: readonly Pool[];
  overhead?: readonly Overhead[]; below?: Below; crystals?: readonly Crystal[];
  // held: what the shelves, the crates and the tombs hold, by the name of each (src/world/contents.ts).
  held?: Readonly<Record<string, Held>>;
  errands?: readonly Errand[]; holes?: readonly Hole[]; people?: readonly Person[];
  opened?: readonly Open[]; roosts?: readonly Roost[];
  // It is not among those offered by name until it has been come to.
  later?: true;
  // rats: how many it has. wakes: where one who falls there wakes, if not where one comes in.
  rats?: number; wakes?: WayTo;
  // facing: as a way's, and south if it is not said.
  start: { at: Point; facing?: number }; wide: number; tall: number; fine: number; step: number[];
}
