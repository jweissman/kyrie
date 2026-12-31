import { PlanBounds } from '../plan-bounds';
import type { Box, FloorPlan, Point } from '../plan-types';
import { InkNames, type InkAlike, type InkName, type InkWanted } from './ink-names';
import { InkPath } from './ink-path';

// What is asked beside a plan: what the places are called, the room the company is in, how tall the names are in the
// drawing's units (a square is 20), whether the company's room and what its ways lead to are named before the rest, and
// how much of the paper a name may be written on, where that is more than the drawing takes; north: where on it the
// mark that says which way is north would stand, if there is one; alike: which places are of a kind, of which one name
// is written, and own: which of those are named by themselves all the same.
export interface InkAsked { names?: Readonly<Record<string, string>>; here?: string; size?: number; near?: boolean;
  within?: Box; north?: Box; alike?: Readonly<Record<string, InkAlike>>; own?: ReadonlySet<string> }
// What is laid over a drawing, and changes while it does not: the edge of each room, the end of each way that goes on
// to a place not drawn, each stair, and the names.
export interface InkMarks {
  rooms: { id: string; d: string; middle: Point }[];
  ends: { id: string; way: string; at: Point }[];
  stairs: { id: string; d: string; at: Point }[];
  names: InkName[];
  // The corner of the mark for the north, where one is asked for.
  north?: Point;
}

// The marks laid over a plan drawn (PlanRelief), as plain values, for whoever draws them.
export class PlanInk {
  static readonly unit = InkPath.unit;
  // What of the paper is drawn on: the left, the top, how far across and down, in the drawing's units.
  // least: at least so many squares each way, with what there is in the middle.
  static frame(plan: FloorPlan, [across, down]: Point = [0, 0]): Box {
    const [x, y, w, h] = PlanBounds.of(plan), { unit } = InkPath, [side, head, foot] = [1.6, 2.2, 2.5];
    const [wide, tall] = [Math.max(across, w + 2 * side), Math.max(down, h + head + foot)];
    return [(x + w / 2 - wide / 2) * unit, (y + (h + foot - head) / 2 - tall / 2) * unit, wide * unit, tall * unit];
  }
  private static square({ width }: FloorPlan, s: number): Box { return [s % width, Math.floor(s / width), 1, 1]; }
  private static middle([x, y, w, h]: Box): Point { return [(x + w / 2) * InkPath.unit, (y + h / 2) * InkPath.unit]; }
  static marks(plan: FloorPlan, asked: InkAsked): InkMarks {
    const { names = {}, size = 11.5, within, here, alike, own, north, near } = asked;
    const wanted: InkWanted = { names, size, frame: within ?? this.frame(plan), ...here !== undefined && { here },
      ...alike && { alike }, ...own && { own }, ...north && { north }, ...near && { first: this.beside(plan, asked) } };
    return {
      rooms: plan.rooms.map(r => ({ id: r.id, d: InkPath.room(r), middle: this.middle(r.at) })),
      ends: plan.ways.filter(w => w.open !== undefined).map(w => ({ id: InkNames.told(plan, w), way: w.id,
        at: this.middle(this.square(plan, w.squares.at(-1)!)) })),
      stairs: plan.leaving.map(l => ({ id: l.id, d: InkPath.box(l.at), at: this.middle(l.at) })),
      ...InkNames.of(plan, wanted) };
  }
  private static beside(plan: FloorPlan, { here }: InkAsked): Set<string> {
    return new Set(plan.ways.flatMap(w => w.a === here || w.b === here ? [w.a, w.b] : []).concat(here ?? []));
  }
}
