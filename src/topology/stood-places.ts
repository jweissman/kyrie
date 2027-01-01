import type { AskedStandOut, AskedStandRoom, AskedStandWay, StandAsked } from 'kyr-cartographer';
import type { GraphPlace, GraphWay, PlaceGraph } from './place-graph';
import type { PropBook } from './prop-book';

// How a kind of room stands and what is in it (data/generation/stands.json).
export type StandRole = Omit<AskedStandRoom, 'id' | 'floor'>;
// The rooms of each role, and what is otherwise of them in one kind of place.
export interface StandTable { roles: Readonly<Record<string, StandRole>>;
  kinds?: Readonly<Record<string, Readonly<Record<string, Partial<StandRole>>>>> }
type Named = Pick<AskedStandRoom, 'name' | 'alike'>;
type Names = ReadonlyMap<string, Named>;
type Asked = Pick<StandAsked, 'id' | 'kind' | 'principle' | 'land' | 'theme' | 'seed' | 'wall' | 'thick' | 'foot'>;

// A place that is drawn as a graph, asked to be stood up as a building: each room by its role, and each way by how it
// may be gone. The land before the gate is the world's own, and none of the building.
export class StoodPlaces {
  private static readonly states: Record<NonNullable<GraphWay['opens']>, NonNullable<AskedStandWay['state']>> =
    { found: 'hidden', unlocked: 'locked', made: 'barred' };
  // What a part of a place is called by, where several are alike.
  private static readonly whose: Readonly<Record<string, string>> = { brothers: "brothers'", sisters: "sisters'",
    north: 'north', south: 'south', east: 'east', west: 'west', high: 'high', middle: 'middle', crossing: 'crossing' };
  // And one that has its own of what the whole has: beside the keep's kitchen, the castle's is the kitchen.
  private static readonly own: Readonly<Record<string, string>> = { outer: 'outer', inner: 'inner', keep: "keep's" };
  private static readonly counted = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth',
    'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth'];
  static roles({ roles, kinds }: StandTable, kind: string): Readonly<Record<string, StandRole>> {
    return { ...roles, ...Object.fromEntries(Object.entries(kinds?.[kind] ?? {}).map(([role, own]) =>
      [role, { ...roles[role]!, ...own }])) };
  }
  static asked({ entry, places, ways }: PlaceGraph, roles: Readonly<Record<string, StandRole>>,
    as: Asked, book?: PropBook): StandAsked {
    const before = places.find(p => p.id === entry && p.role === 'approach'), out = ways.find(w => w.a === entry || w.b === entry);
    const first = before && out ? out.a === entry ? out.b : out.a : entry, own = places.filter(p => p !== before)
      .sort((p, q) => +(q.id === first) - +(p.id === first));
    const names = this.names(own, roles);
    const rooms = own.map((place): AskedStandRoom => {
      const role = this.role(place, roles);
      const key = `${as.id} ${as.seed} ${place.id}`, land = place.depth ? 'under' : as.land;
      const hanging = book?.hanging(place.role!, key, land);
      const pieces = book?.pieces(place.role!, role.pieces, key, land) ?? role.pieces;
      return { ...role, pieces, ...hanging && { hanging }, id: place.id, ...names.get(place.id)!,
        ...place.depth && { floor: -place.depth } };
    });
    const kept = ways.filter(w => !before || (w.a !== entry && w.b !== entry));
    // What goes out to that land and is not the way in goes down out of the floor of the room that it is come to from.
    const outs = ways.filter(w => !kept.includes(w) && w !== out).map((w): AskedStandOut => ({ id: w.id,
      a: w.a === entry ? w.b : w.a, ...w.kind === 'crawl' ? { name: 'the crawl under the wall', crawl: true as const }
        : { name: 'the way out' },
      ...w.opens && { state: this.states[w.opens] } }));
    const open = new Set(rooms.filter(r => r.open || r.walk || r.arched).map(r => r.id));
    return { ...as, rooms, gate: 'the way in', ...outs.length && { outs },
      ways: kept.map(w => this.way(w, names, open)) };
  }
  private static role({ id, role }: GraphPlace, roles: Readonly<Record<string, StandRole>>): StandRole {
    const own = roles[role ?? ''];
    if (!own) { throw new Error(`Nothing says how ${role ?? id} stands`); }
    return own;
  }
  private static way({ id, a, b, kind, opens }: GraphWay, names: Names,
    open: ReadonlySet<string>): AskedStandWay {
    const to = names.get(b)!.name;
    return { id, a, b, name: kind === 'stair' ? `the stair to ${to}` : open.has(b) ? `the way to ${to}` : `the door of ${to}`,
      ...opens && { state: this.states[opens] }, ...opens === 'found' && { hidden: true as const }, ...kind === 'crawl' && { crawl: true as const } };
  }
  // The name of each: its role's, and which of them it is where there are several. Those told apart by a
  // number alone are alike.
  private static names(places: readonly GraphPlace[], roles: Readonly<Record<string, StandRole>>): Names {
    const out = new Map<string, Named>(), alike = Map.groupBy(places, p => this.role(p, roles).name);
    for (const [name, all] of alike) {
      const bare = name.replace(/^the /, ''), told = all.map(p => (p.part ?? '').split('.').reverse()
        .map(word => this.whose[word] ?? this.own[word]).find(word => word !== undefined));
      const owned = told.every(word => word === undefined || Object.values(this.own).includes(word));
      const apart = (owned || !told.includes(undefined)) && new Set(told).size === all.length;
      for (const [i, { id }] of all.entries()) {
        out.set(id, all.length === 1 ? { name } : apart ? { name: told[i] === undefined ? name : `the ${told[i]} ${bare}` }
          : { name: `the ${this.counted[i] ?? `${i + 1}th`} ${bare}`, alike: name });
      }
    }
    return out;
  }
}
