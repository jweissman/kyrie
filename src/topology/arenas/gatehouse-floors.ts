import { StructurePlan, type PlanLeaving, type Point } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import { ArenaLinks } from './arena-links';
import type { Laid, Spawn } from './arena-types';
import { Gatehouse } from './gatehouse';

interface Floor { floor: number; name: string; asks: string }

// The gatehouse at the foot of the hill (DR-693, OR-14183), each storey of it a place, and all three of one record and
// so on the same squares: the road through it with the court, the walk and the bridge over those, and the cellars.
export class GatehouseFloors {
  static readonly kind = 'gatehouse';
  private static readonly floors: Readonly<Record<string, Floor>> = {
    gatehouse: { floor: 0, name: 'The gatehouse',
      asks: 'One road under a bridge, and a door on either hand: whoever holds the gateway holds the road.' },
    'gatehouse-over': { floor: 1, name: 'The gatehouse, above',
      asks: 'One walk about a court, with rooms all along it: there is always another way round.' },
    'gatehouse-under': { floor: -1, name: 'The gatehouse cellars',
      asks: 'An undercroft and a lock-up with a gate between: two stairs up, and no other way out.' } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  static laid(key: string, kind: string): Laid {
    const { floor, name, asks } = this.floors[kind]!, plan = StructurePlan.of(Gatehouse.record(key), { floor });
    const spawns = plan.leaving.map(l => this.way(kind, l));
    const first = spawns.find(s => s.id === 'way_to_the_hall') ?? spawns[0]!;
    const water = plan.fixtures.filter(f => f.kind === 'basin').map(({ of, room, at: [x, y, w, h] }) =>
      ArenaDraft.still(`${room}/${of}`, [x + w / 2, y + h / 2], w));
    return { key, kind, name, asks, plan, spawns, start: first.at, ...water.length && { water } };
  }
  // How far in from a road's end whoever comes by it stands: clear of the arch that is over that.
  private static readonly within = 5;
  private static way(kind: string, { id, at, side, by, shut, mouth: [line] = [] }: PlanLeaving): Spawn {
    const to = ArenaLinks.to(kind, id);
    if (by === 'stair') { return { ...ArenaDraft.end(id, at, side), to: to! }; }
    // Its mouth is a box, told from its upper left corner about (ArenaDraft.box).
    const [dx, dy] = ArenaDraft.toward[side], [a, , b] = line as [Point, Point, Point];
    const [left, top] = [Math.min(a[0], b[0]), Math.min(a[1], b[1])];
    const [w, h] = [Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])];
    const off = this.within, half = [w / 2 - dx * (w / 2 + off), h / 2 - dy * (h / 2 + off)] as const;
    // Nobody can go in under a gate that is down, and the road's is: whoever comes up to it is let out before it.
    const through = shut ? ArenaDraft.upTo([left, top, w, h], side) : [left, top, w, h] as const;
    return { id, at: [left + half[0], top + half[1]], facing: (side + 2) % 4 as Spawn['facing'],
      through, ...to ? { to } : { shut: 'barred' as const } };
  }
}
