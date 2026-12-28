import { type Entity, type Module, EntityIndex } from 'kyr-lang';

interface Walk { id: string; minutes: number; legs: readonly unknown[] }

// A town's rooms, found once for the module's places (again where they grow): every room of the world had been
// walked up through its places for every page in a town, to find the town's (OR-863).
export class TownRooms {
  private static readonly towns = new WeakMap<Map<string, Entity>, Map<string, ReadonlySet<string>>>();
  static of(module: Module, town: string): ReadonlySet<string> {
    const index = EntityIndex.of(module.entities), { byId } = index;
    const towns = this.towns.get(byId) ?? new Map<string, ReadonlySet<string>>();
    this.towns.set(byId, towns);
    let rooms = towns.get(town);
    if (!rooms) {
      rooms = new Set([...index.held(town)].filter(id => byId.get(id)!.type === 'place'
        && byId.get(id)!.space?.kind === 'room'));
      towns.set(town, rooms);
    }
    return rooms;
  }
  // The walks about a town from a place of it (Itineraries.around), the nearest first. A village stands about one
  // green: from a house of it every other house is out by the same door and one step on. So a house gives only its way
  // out, and the green, every house a step from it, only those: each walk is by way of a place that has it (round), and
  // is led to where the aim or a need goes by it, and nowhere else (WalkRows; DR-510, OR-13284: every house of the
  // village had named them all again). Not back to somewhere out of doors the company has been to (been: OR-8560). A
  // town with lanes, or a place with more than one way out, keeps its walks, so that going about it is not going back
  // to its square every time. routes: the way to every room of the town from here, those a step off among them.
  static walks<W extends Walk>(module: Module, at: { town: string; here: string }, routes: W[],
    been: (place: string) => boolean): (W & { round?: true })[] {
    const { byId } = EntityIndex.of(module.entities);
    const own = new Set([at.here, ...routes.map(r => r.id)].filter(id => byId.get(id)?.space?.parent === at.town));
    const walks = routes.filter(r => r.legs.length > 1).toSorted((a, b) => a.minutes - b.minutes);
    const houses = walks.filter(w => own.has(w.id)), out = routes.length - walks.length;
    const about = own.has(at.here) && houses.every(w => w.legs.length === 2) && (!houses.length || out === 1);
    return about ? walks.map(w => (own.has(w.id) || !been(w.id) ? { ...w, round: true as const } : w)) : walks;
  }
}
