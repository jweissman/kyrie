import { Chance } from './chance';
import { FloorWear } from './floor-wear';
import { Furnisher } from './furnisher';
import type { Ground } from './ground';
import type { AskedWay, FloorPlan, Made, PlanAsked, PlanRoom, PlanWay } from './plan-types';
import { RoomSetter } from './room-setter';
import { WayEnds } from './way-ends';
import { WayFinder } from './way-finder';

interface Laid { ground: Ground; rooms: PlanRoom[]; ways: PlanWay[]; finder: WayFinder }

// A floor laid out: rooms, then the corridors between them, the doors and the stairs, and at last what stands and lies
// about. Whatever is asked for the same is laid the same.
export class FloorPlanner {
  // How much rock is left between two rooms: so much, and more where a corridor cannot be had without going over
  // another.
  static readonly between = [3, 4, 5] as const;
  private static readonly stray: Record<Made, number> = { built: 0, cut: 0.5, cave: 2 };
  static plan(asked: PlanAsked): FloorPlan {
    this.checked(asked);
    const chance = new Chance(asked.seed);
    if (!asked.places.length) {
      return { width: 1, height: 1, made: asked.made, rooms: [], ways: [], doors: [], leaving: [], fixtures: [],
        floor: [''] };
    }
    const { ground, rooms, ways, finder } = this.best(asked, chance);
    const ends = new WayEnds(asked, { ground, rooms, finder, chance }), leaving = ends.leaving();
    const laid = { ground, rooms, ways, leaving, chance }, wet = FloorWear.wet(asked, laid);
    const fixtures = Furnisher.of(asked, { ...laid, wet });
    return { width: ground.width, height: ground.height, made: asked.made, rooms, ways, doors: ends.doors(ways),
      leaving, fixtures, floor: FloorWear.of(asked, laid, wet) };
  }
  private static checked({ places, ways, leaving }: PlanAsked): void {
    const ids = new Set(places.map(p => p.id)), cells = new Set(places.map(p => p.at.join()));
    if (ids.size < places.length) { throw new Error('Two places of a plan have one name'); }
    if (cells.size < places.length) { throw new Error('Two places of a plan have one cell'); }
    const lost = [...ways.flatMap(w => [w.a, w.b]), ...leaving.map(l => l.from)].find(id => !ids.has(id));
    if (lost !== undefined) { throw new Error(`A way of a plan goes to ${lost}, which is not on it`); }
    if (ways.some(w => w.a === w.b)) { throw new Error('A way of a plan goes from a place to itself'); }
  }
  private static best(asked: PlanAsked, chance: Chance): Laid {
    let best: Laid | undefined, least = Infinity;
    for (const between of this.between) {
      const laid = this.laid(asked, chance, between), over = laid.ways.reduce((n, w) => n + w.over.length, 0);
      if (over < least) { best = laid; least = over; }
      if (!over) { break; }
    }
    return best!;
  }
  // The ways there from the first before those found later, and the short ones before the long.
  private static laid(asked: PlanAsked, chance: Chance, between: number): Laid {
    const { ground, rooms } = RoomSetter.set(asked, chance, between);
    const finder = new WayFinder(ground, rooms, chance, this.stray[asked.made]);
    const number = new Map(rooms.map((r, i) => [r.id, i + 1])), far = this.far(asked);
    const order = [...asked.ways].sort((p, q) => Number(!!p.later) - Number(!!q.later)
      || far.get(p)! - far.get(q)! || (p.id < q.id ? -1 : 1));
    const ways = order.map(w => WayEnds.asWay(w, finder.lead(number.get(w.a)!, number.get(w.b)!)));
    return { ground, rooms, ways, finder };
  }
  // How many cells each way goes.
  private static far({ places, ways }: PlanAsked): Map<AskedWay, number> {
    const at = new Map(places.map(p => [p.id, p.at]));
    return new Map(ways.map(w => {
      const [x, y] = at.get(w.a)!, [i, j] = at.get(w.b)!;
      return [w, Math.abs(x - i) + Math.abs(y - j)];
    }));
  }
}
