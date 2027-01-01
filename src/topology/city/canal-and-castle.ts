import { StructurePlan, type PlaceBook, type PlanLeaving, type Point, type Structure } from 'kyr-cartographer';
import { ArenaDraft } from '../arenas/arena-draft';
import type { Laid, Spawn } from '../arenas/arena-types';
import { CityWards } from './city-wards';
import { WardSeen } from './ward-seen';

interface Floor { floor: number; name: string; asks: string; start: Point }

// The first two wards made by rule (OR-14312, OR-14315): the market on the canal, and the palace's beside it under the
// castle's gate. The palace's street is as high as the market's raised walk, and one goes from the one to the other.
export class CanalAndCastle {
  // The city that they are of, and the first of their cells in it.
  private static readonly of = { city: 'city 180', at: [17, 11], size: [2, 1] } as const;
  private static readonly floors: Readonly<Record<string, Floor>> = {
    'canal-and-castle': { floor: 1, name: 'Under the castle gate',
      asks: 'A forecourt with the castle over it, and a market going down to the water.', start: [96, 41] },
    'canal-and-castle-quays': { floor: -1, name: 'The basin', asks: 'A narrow quay about deep water.',
      start: [20, 29] },
    'canal-and-castle-street': { floor: 0, name: 'The low market', asks: 'Stalls, and one bridge over the canal.',
      start: [24, 43] },
    'canal-and-castle-high': { floor: 2, name: 'The high street',
      asks: 'One long street, and the market a storey under it.', start: [32, 16] },
    'canal-and-castle-wall': { floor: 3, name: 'The castle wall', asks: 'A wall between two towers, over the gate.',
      start: [96, 7] } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static readonly kindsBy: ReadonlyMap<number, string> =
    new Map(Object.entries(this.floors).map(([kind, { floor }]) => [floor, kind]));
  readonly record: Structure;
  // book: what a city is made of, which whoever asks for one hands in.
  constructor(book: PlaceBook) {
    const { city, at, size } = CanalAndCastle.of;
    this.record = CityWards.city(book, city).record('canal-and-castle', at, size);
  }
  laid(key: string, kind: string): Laid {
    const { floor, name, asks, start } = CanalAndCastle.floors[kind]!;
    const plan = StructurePlan.of(this.record, { floor });
    return { key, kind, name, asks, plan, spawns: plan.leaving.map(l => this.way(floor, l)), start,
      storeyed: WardSeen.of(this.record, CanalAndCastle.kindsBy, floor) };
  }
  private way(floor: number, { id, at, side, by, mouth: [line] = [] }: PlanLeaving): Spawn {
    if (by === 'stair') {
      const { rooms, ways } = this.record, { a, b } = ways.find(w => w.id === id)!;
      const on = rooms.filter(r => r.id === a || r.id === b).map(r => r.floor ?? 0).find(f => f !== floor);
      const arena = CanalAndCastle.kindsBy.get(on!)!;
      return { ...ArenaDraft.end(id, at, side), to: { arena, way: id } };
    }
    // Where these two end the city goes on, and nobody is stopped by a gate.
    const [[x, y], , [r, b]] = line as [Point, Point, Point], [dx, dy] = ArenaDraft.toward[side];
    return { id, at: [(x + r) / 2 - dx * 1.6, (y + b) / 2 - dy * 1.6], facing: (side + 2) % 4 as Spawn['facing'] };
  }
}
