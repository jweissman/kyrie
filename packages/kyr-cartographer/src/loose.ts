import { Candles } from './candles';
import type { FloorPlan, PlanFixture, Point } from './plan-types';
import { PlanSolids } from './plan-solids';
import { PointedAt } from './pointed-at';
import type { StructureThing } from './structure-types';

// What a thing is made of, for whoever would break it.
export type Stuff = 'wax' | 'wood' | 'clay' | 'iron' | 'stone' | 'cloth';
// Something that stands on a floor and is no part of it: it may be pushed, thrown or broken. name: as it is pointed at
// (Pointed). kind: which of the pictures of it is its own (LooseLook). at: its middle on the floor, in squares. turn:
// how many sixteenths of a whole turn it stands clockwise from how it is pictured first, lying across the page with its
// face to the foot of it. foot: how far across and down it is as it is pictured first; or, of what is round, how far
// its edge is from its middle. weight: in pounds.
export interface Loose { name: string; kind: string; at: Point; turn: number; foot: Point | number; high: number;
  of: Stuff; weight: number; cluster?: { feet: readonly Point[]; radius: number } }

// What is loose on a floor told apart from the floor itself.
export class LooseThings {
  static readonly turns = 16;
  // Of each kind that is loose: what it is made of, and how heavy a square of it is.
  static readonly made: Partial<Record<StructureThing, readonly [Stuff, number]>> = { chair: ['wood', 15],
    gabledchair: ['wood', 18], pegchair: ['wood', 27], latticechair: ['wood', 14],
    bentchair: ['wood', 11], bronzechair: ['wood', 36], sailchair: ['wood', 9], stool: ['wood', 8],
    crate: ['wood', 40], barrel: ['wood', 70], urn: ['clay', 15], candles: ['wax', 6], bench: ['wood', 25],
    shelf: ['wood', 110], bier: ['stone', 500], chest: ['wood', 60], table: ['wood', 40], books: ['cloth', 9] };
  // The floor with none of it there, and all that was; and the gems, which are fast in their places and are pictured by
  // themselves because each is dark or lit. The names are those it has with everything in its place.
  static apart(plan: FloorPlan): { floor: FloorPlan; loose: Loose[]; looks: Map<string, PlanFixture>;
    gems: PlanFixture[] } {
    const kept: PlanFixture[] = [], gems: PlanFixture[] = [], loose: Loose[] = [];
    const looks = new Map<string, PlanFixture>();
    const high = new Map<string, number>();
    for (const f of plan.fixtures) {
      if (f.kind === 'gem') { gems.push(f); continue; }
      if (!this.made[f.kind]) { kept.push(f); continue; }
      const kind = this.kind(f), look = this.first(f);
      if (!looks.has(kind)) { looks.set(kind, look); high.set(kind, PointedAt.high(plan, look)); }
      loose.push(this.one(plan, f, high.get(kind)!));
    }
    return { floor: { ...plan, fixtures: kept }, loose, looks, gems };
  }
  private static one(plan: FloorPlan, f: PlanFixture, high: number): Loose {
    const [x, y, w, h] = PlanSolids.foot(f), [, , a, b] = PlanSolids.foot(this.first(f)), round = PlanSolids.is(f.kind);
    const [of, weight] = this.made[f.kind]!;
    return { name: PointedAt.named(plan, f), kind: this.kind(f), at: [this.near(x + w / 2), this.near(y + h / 2)],
      ...f.kind === 'candles' && { cluster: { feet: Candles.feet, radius: Candles.radius } },
      turn: round || f.kind === 'candles' ? 0 : this.turn(f),
      foot: round ? this.near(a / 2) : [this.near(a), this.near(b)], high, of,
      weight: weight * f.at[2] * f.at[3] };
  }
  private static near(n: number): number { return Math.round(n * 1000) / 1000; }
  private static long({ at: [, , w, h] }: PlanFixture): Point { return [Math.max(w, h), Math.min(w, h)]; }
  // Those of a kind that are of one size are pictured once, and a table once for each use it is in.
  static kind(f: PlanFixture): string {
    const [long, deep] = this.long(f);
    const pattern = f.prop ? `-${f.prop.name}` : '';
    return `${f.kind}${pattern}${long > 1 || deep > 1 ? `-${long}x${deep}` : ''}${f.laid ? `-${f.laid}` : ''}`;
  }
  // The same thing lying across the page, facing the foot of it.
  private static first(f: PlanFixture): PlanFixture {
    const [long, deep] = this.long(f);
    return { kind: f.kind, at: [0, 0, long, deep], facing: 1, ...f.prop && { prop: f.prop },
      ...f.laid && { laid: f.laid } };
  }
  // One that lies the other way than it faces is turned as it lies.
  private static turn({ at: [, , w, h], facing }: PlanFixture): number {
    const quarter = this.turns / 4;
    if (w === h || (w > h) === (facing % 2 === 1)) { return (facing + 3) % 4 * quarter; }
    return w > h ? 0 : quarter;
  }
}
