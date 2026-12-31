import type { AskedStandRoom, AskedStandWay, StandAsked } from 'kyr-cartographer';
import type { GraphPlace, GraphWay, PlaceGraph } from './place-graph';

// How a kind of room stands and what is in it (data/generation/stands.json).
export type StandRole = Omit<AskedStandRoom, 'id' | 'floor'>;
type Names = ReadonlyMap<string, string>;
type Asked = Pick<StandAsked, 'id' | 'kind' | 'principle' | 'land' | 'theme' | 'seed'>;

// A place that is drawn as a graph, asked to be stood up as a building: each room by its role, and each way by how it
// may be gone. The land before the gate is the world's own, and none of the building.
export class StoodPlaces {
  private static readonly states: Record<NonNullable<GraphWay['opens']>, NonNullable<AskedStandWay['state']>> =
    { found: 'hidden', unlocked: 'locked', made: 'barred' };
  // What a part of a place is called by, where several are alike.
  private static readonly whose: Readonly<Record<string, string>> = { brothers: "brothers'", sisters: "sisters'",
    north: 'north', south: 'south', east: 'east', west: 'west', high: 'high', middle: 'middle', crossing: 'crossing' };
  private static readonly counted = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth',
    'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth'];
  static asked({ entry, places, ways }: PlaceGraph, roles: Readonly<Record<string, StandRole>>, as: Asked): StandAsked {
    const before = places.find(p => p.id === entry && p.role === 'approach'), out = ways.find(w => w.a === entry || w.b === entry);
    const first = before && out ? out.a === entry ? out.b : out.a : entry, own = places.filter(p => p !== before)
      .sort((p, q) => +(q.id === first) - +(p.id === first));
    const names = this.names(own, roles);
    const rooms = own.map((place): AskedStandRoom => {
      const role = this.role(place, roles);
      return { ...role, id: place.id, name: names.get(place.id)!, ...place.depth && { floor: -place.depth } };
    });
    const kept = ways.filter(w => !before || (w.a !== entry && w.b !== entry));
    const open = new Set(rooms.filter(r => r.open || r.walk || r.arched).map(r => r.id));
    return { ...as, rooms, gate: 'the way in', ways: kept.map(w => this.way(w, names, open)) };
  }
  private static role({ id, role }: GraphPlace, roles: Readonly<Record<string, StandRole>>): StandRole {
    const own = roles[role ?? ''];
    if (!own) { throw new Error(`Nothing says how ${role ?? id} stands`); }
    return own;
  }
  private static way({ id, a, b, kind, opens }: GraphWay, names: Names,
    open: ReadonlySet<string>): AskedStandWay {
    const to = names.get(b)!;
    return { id, a, b, name: kind === 'stair' ? `the stair to ${to}` : open.has(b) ? `the way to ${to}` : `the door of ${to}`,
      ...opens && { state: this.states[opens] }, ...opens === 'found' && { hidden: true as const }, ...kind === 'crawl' && { crawl: true as const } };
  }
  // The name of each: its role's, and which of them it is where there are several.
  private static names(places: readonly GraphPlace[], roles: Readonly<Record<string, StandRole>>): Names {
    const out = new Map<string, string>(), alike = Map.groupBy(places, p => this.role(p, roles).name);
    for (const [name, all] of alike) {
      const bare = name.replace(/^the /, ''), told = all.map(p => (p.part ?? '').split('.').reverse()
        .map(word => this.whose[word]).find(word => word !== undefined));
      const apart = !told.includes(undefined) && new Set(told).size === all.length;
      for (const [i, { id }] of all.entries()) {
        out.set(id, all.length === 1 ? name : `the ${apart ? told[i]! : this.counted[i] ?? `${i + 1}th`} ${bare}`);
      }
    }
    return out;
  }
}
