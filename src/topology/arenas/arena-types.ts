import type { Point, Side, StopsAsked, Structure } from 'kyr-cartographer';

// Where foes come in: the middle of them as they stand in the way, in squares, and the side they face, 0 east, 1 south,
// 2 west, 3 north. wide: a body of two squares can come in there as well.
export interface Spawn { at: Point; facing: Side; wide?: true }
// A place to fight in (OR-14116). asks: what it asks of whoever fights there, in a line.
export interface Arena { key: string; kind: string; name: string; asks: string; record: Structure; start: Point;
  spawns: readonly Spawn[];
  // What a thing in it stops, where that is not as elsewhere (PlanStops).
  stops?: StopsAsked['stops'] }
// The same as grids and measures, for whoever plays in it and draws nothing (ArenaSheets).
export interface ArenaSheet extends Omit<Arena, 'record' | 'start' | 'stops'> {
  start: { at: Point };
  // How many squares across and down; and how many points there are to a square in the grids.
  wide: number; tall: number; fine: number;
  // Where a step is stopped, and where a bolt is: each in runs, row by row (Runs), beginning with what is open.
  step: readonly number[]; bolt: readonly number[];
  // What of the plan its picture is of: the left, the top, and how many squares across and down.
  box: readonly [left: number, top: number, across: number, down: number];
}
