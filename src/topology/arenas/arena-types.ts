import type { Box, Fire, FloorPlan, Loose, Point, Pointed, Side, StructureCut, StopsAsked,
  Structure, GroundTold } from 'kyr-cartographer';
import type { WayTo } from './arena-links';

// A way in and out: the middle of whoever comes in by it as they stand there, in squares, and the side they face, 0
// east, 1 south, 2 west, 3 north. wide: a body of two squares can come in there as well. through: the ground that
// takes whoever comes onto it to where the way leads. to: where that is. shut: it leads nowhere, and is drawn barred.
// One with neither is open country, where foes come from and nobody goes.
export interface Spawn { id: string; at: Point; facing: Side; wide?: true; through?: Box; to?: WayTo; shut?: 'barred';
  // What whoever goes by it carries: its gate is down to everybody else, and in its picture.
  key?: string;
  // It is a stair up.
  up?: true;
  // It is a stair in the floor itself: on which squares, and the side that it goes to.
  steps?: { at: Box; side: Side } }
// A stone set up in it that makes whoever touches it somebody (DR-691). name: as it is pointed at. of: the class it is
// for, by its id. at: its middle; reach: how far its foot goes from that, which stops a step as a wall does. stand:
// where whoever would touch it stands, and the side they face there, as near as one of four is.
export interface Crystal { name: string; of: string; cut: StructureCut; at: Point; reach: number; stand: Point;
  facing: Side }
// A phase of the moon laid in its floor: nth of the month from none, its middle, and how far its ring goes from that.
export interface Phase { name: string; nth: number; at: Point; reach: number }
// A place for somebody to stand: what it is called there, its middle, and the side that they face.
export interface Stand { id: string; at: Point; facing: Side }
// Still water that is gone into: its line on the floor; so much of that as is not hidden by its rim, which is where it
// is drawn; how high its rim is; and how deep it is under the floor, where it lies level with that.
export interface Pool { name: string; at: readonly Point[]; seen: readonly Point[]; rim: number; deep: number }
// An edge with nothing beneath it but what lies so deep, as the water off a quay: the squares past it, and how far down
// that is. Nobody walks there, and whoever is thrown over it is gone (DR-772).
export interface Brink { at: Box; deep: number }
// Where birds come down: its middle, how far about that they are, and how many sleep there at first.
export interface Roost { at: Point; reach: number; many: number }
// A stair from one storey to the next: the squares it stands on, the same on both; which side it goes up to (0 is the
// east, and on by the south); and from how high to how high. id: the way that it is, on both.
export interface Flight { id: string; at: Box; up: Side; from: number; to: number }
// The building that it is one storey of, where the others are seen from it, each at its own height (OR-14312): how high
// its own floor is; every storey, the lowest first, by the kind of arena that it is; what is built there; and the
// stairs. solids: what it is drawn as, where that is not its floors (web/solids), and where that begins in it;
// across: how many squares are seen of it at first from side to side, where it is not as elsewhere (ArenaView);
// seen: what may be looked at of it, where that is more than its floors; ahead: how far to the north of whoever plays
// the view is, where what they go to lies there; opens: how far about them what is over them is opened (ArenaWell);
// wet: it has water, which stops a step and no bolt.
export interface Storeyed { up: number; all: readonly { arena: string; floor: number; up: number }[];
  masses?: Structure['masses']; stairs?: readonly Flight[];
  // beside: no part of one storey lies over another, and a fight is had on all of them (HallJoined).
  beside?: true;
  // How high the ground is everywhere, where it rises and falls (GroundHeights): of a place of solids alone.
  ground?: GroundTold;
  solids?: { of: string; at: Point; across?: number; seen?: Box; ahead?: number; over?: Structure['masses'];
    under?: readonly string[]; opens?: number; wet?: true } }
// A place to fight in (OR-14116). asks: what it asks of whoever fights there, in a line.
export interface Arena { key: string; kind: string; name: string; asks: string; record: Structure; start: Point;
  spawns: readonly Spawn[];
  crystals?: readonly Crystal[];
  phases?: readonly Phase[];
  water?: readonly Pool[];
  brinks?: readonly Brink[];
  // How many times as many come to a fight in it as elsewhere of those who harm from afar: where all of it is in reach
  // of whoever plays (Hall).
  throws?: number;
  roosts?: readonly Roost[];
  storeyed?: Storeyed;
  // Where somebody may be given a place to stand, by name.
  stands?: readonly Stand[];
  // The places of a life that are parts of it, each by its name there and its squares: whoever crosses into one is
  // there.
  parts?: readonly { id: string; at: Box }[];
  // What one storey of a place has that no other of it has, and who belongs there (DR-738).
  own?: { thing: string; who: string };
  // Where the corner that it is all told from is, when something is built on to the north or the west of it: a place
  // less this stays what it was, whatever is built on after.
  from?: Point;
  // What a thing in it stops, where that is not as elsewhere (PlanStops).
  stops?: StopsAsked['stops'] }
// The same with its floor laid, which may be any floor at all.
export interface Laid extends Omit<Arena, 'record'> { plan: FloorPlan }
// The same as grids and measures, for whoever plays in it and draws nothing (ArenaSheets).
export interface ArenaSheet extends Omit<Laid, 'plan' | 'start' | 'stops'> {
  start: { at: Point };
  // How many squares across and down; and how many points there are to a square in the grids.
  wide: number; tall: number; fine: number;
  // Where a step is stopped, and where a bolt is: each in runs, row by row (Runs), beginning with what is open. What is
  // loose is not in either, and is told by itself.
  step: readonly number[]; bolt: readonly number[];
  loose: readonly Loose[];
  // What burns on it, but for what is loose: no flame nor light of theirs is in its painting.
  fires: readonly Fire[];
  // All of it that can be pointed at, what is loose too, the nearest first.
  pointed: readonly Pointed[];
  // What of the plan its picture is of: the left, the top, and how many squares across and down.
  box: Box;
}
