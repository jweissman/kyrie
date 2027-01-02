import { StructurePlan, type PlanLeaving, type Point, type Structure, type StructureTheme } from 'kyr-cartographer';
import { ArenaDraft } from '../arenas/arena-draft';
import { ArenaLinks } from '../arenas/arena-links';
import type { Laid, Spawn, Stand } from '../arenas/arena-types';
import { WardSeen } from './ward-seen';

// One floor of a ward, as an arena: which it is, what it is called, where one begins on it, and what its own stone is,
// where that is not the whole ward's; and where somebody may be given a place to stand.
export interface WardFloor { floor: number; name: string; asks: string; start: Point; theme?: StructureTheme;
  stands?: readonly Stand[]; own?: Laid['own']; roosts?: Laid['roosts'] }

// The floors of one ward that stand over one another, each of them an arena, and the stairs from each to the next.
export class WardFloors {
  private readonly kinds: ReadonlyMap<number, string>;
  constructor(readonly record: Structure, private readonly floors: Readonly<Record<string, WardFloor>>) {
    this.kinds = new Map(Object.entries(floors).map(([kind, { floor }]) => [floor, kind]));
  }
  laid(key: string, kind: string): Laid {
    const { record } = this, { floor, name, asks, start, stands, own, roosts,
      theme = record.theme } = this.floors[kind]!;
    const plan = StructurePlan.of({ ...record, theme }, { floor });
    return { key, kind, name, asks, plan, spawns: plan.leaving.map(l => this.way(floor, l)), start,
      ...stands && { stands }, ...own && { own }, ...roosts && { roosts },
      storeyed: WardSeen.of(record, this.kinds, floor) };
  }
  // How far in from the floor a way out goes, in squares: a body stands no nearer the edge than its own width, and has
  // to come more than half way along it.
  private static readonly deep = 1.2;
  private way(floor: number, { id, at, side, by, mouth: [line] = [] }: PlanLeaving): Spawn {
    if (by === 'stair') {
      const { rooms, ways } = this.record, { a, b } = ways.find(w => w.id === id)!;
      const on = rooms.filter(r => r.id === a || r.id === b).map(r => r.floor ?? 0).find(f => f !== floor);
      return { ...ArenaDraft.end(id, at, side), to: { arena: this.kinds.get(on!)!, way: id } };
    }
    // Where these end the city goes on, and nobody is stopped by a gate; or the next place does (ArenaLinks).
    const [[x, y], , [r, b]] = line as [Point, Point, Point], [dx, dy] = ArenaDraft.toward[side];
    const to = ArenaLinks.to(this.kinds.get(floor)!, id), { deep } = WardFloors;
    return { id, at: [(x + r) / 2 - dx * 1.6, (y + b) / 2 - dy * 1.6], facing: (side + 2) % 4 as Spawn['facing'],
      ...to && { to, through: dx ? [dx > 0 ? x : r - deep, y, deep, b - y] as const
        : [x, dy > 0 ? y : b - deep, r - x, deep] as const } };
  }
}
