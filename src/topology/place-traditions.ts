import { GraphReach } from './graph-reach';
import type { GraphPlace, PlaceGraph } from './place-graph';

// What a people's rooms give and want, as its author writes it (DR-671): by tradition, and `all` for what holds in
// every one, what each role gives, and what each cannot do without. A room's own wants go by its role; those of the
// room a place is for, whatever that is, are its `heart`'s (DR-654), so that a shrine, a hall and a library of one
// tradition are put together alike. And of what each is made, for what befalls it (PlaceEvents): what burns, and what
// is open ground.
export interface TraditionTable {
  gives: Record<string, Record<string, string[]>>;
  wants: Record<string, Record<string, Record<string, Wish>>>;
  wood?: string[]; open?: string[];
}
// How a room would have what it wants: within so many ways of it, which is all a number says; on which floor, by its
// own; passed by whoever comes to it from the way in, but for hidden ways; and round, where that is on a way round, so
// that it is come to on two sides, or never (false), so that there is one way by it.
export type Wish = number | Lying;
interface Lying { within?: number; lies?: 'below' | 'level' | 'above'; past?: true; round?: boolean }
// A room that goes without: which, what it wants, and how that ought to lie.
export interface Want extends Lying { by: string; role: string; what: string }
type Room = Pick<GraphPlace, 'id' | 'role' | 'depth' | 'was' | 'tradition' | 'heart'>;
type Way = { a: string; b: string; opens?: string };
export interface Standing { entry: string; places: readonly Room[]; ways: readonly Way[] }

export class PlaceTraditions {
  static readonly all = 'all';
  static readonly heart = 'heart';
  private static readonly lies = ['below', 'level', 'above'];
  private readonly table: TraditionTable;
  constructor(table?: TraditionTable) {
    this.table = table ?? { gives: {}, wants: {} };
    const { all } = PlaceTraditions, { gives, wants } = this.table;
    for (const [tradition, rooms] of Object.entries(wants)) {
      const given = new Set([all, tradition].flatMap(t => Object.values(gives[t] ?? {})).flat());
      for (const [role, wished] of Object.entries(rooms)) {
        for (const [what, wish] of Object.entries(wished)) {
          this.sound(`${tradition}: a ${role}`, { what, wish }, given);
        }
      }
    }
  }
  private sound(who: string, { what, wish }: { what: string; wish: Wish }, given: ReadonlySet<string>): void {
    if (!given.has(what)) { throw new Error(`${who} wants ${what}, which no room gives: ${[...given].join(', ')}`); }
    const { within, lies, past, round, ...odd } = PlaceTraditions.lying(wish), [more] = Object.keys(odd);
    if (more) { throw new Error(`${who} wants ${what} by ${more}, and it is said by within, lies, past and round`); }
    if (within !== undefined && (!Number.isInteger(within) || within < 1)) {
      throw new Error(`${who} wants ${what} within ${within}, which is no number of ways`);
    }
    if (lies !== undefined && !PlaceTraditions.lies.includes(lies)) {
      throw new Error(`${who} wants ${what} to lie ${lies}: ${PlaceTraditions.lies.join(', ')}`);
    }
    if (within === undefined && !lies && !past && round === undefined) { throw new Error(`${who} wants ${what}, and does not say how`); }
  }
  private static lying(wish: Wish): Lying { return typeof wish === 'number' ? { within: wish } : wish; }
  // Told to an author: "wants founder below, within 1".
  static said({ what, within, lies, past, round }: Want): string {
    return `wants ${what} ${[lies, within && `within ${within}`, past && 'passed on the way to it',
      round !== undefined && `on ${round ? 'a' : 'no'} way round`].filter(x => !!x).join(', ')}`;
  }
  get names(): string[] { return Object.keys(this.table.wants).filter(t => t !== PlaceTraditions.all); }
  gives(tradition: string | undefined, role: string | undefined): readonly string[] {
    return [PlaceTraditions.all, tradition ?? ''].flatMap(t => this.table.gives[t]?.[role ?? ''] ?? []);
  }
  private wants(tradition: string, room: Room): Record<string, Wish> {
    const of = [PlaceTraditions.all, tradition].map(t => this.table.wants[t] ?? {});
    return Object.assign({}, ...of.map(t => t[this.role(room)]),
      ...room.heart ? of.map(t => t[PlaceTraditions.heart]) : []) as Record<string, Wish>;
  }
  burns(role: string): boolean { return this.table.wood?.includes(role) ?? false; }
  open(role: string): boolean { return this.table.open?.includes(role) ?? false; }
  // Each room is read as what it was made to be.
  private role({ was, role }: Room): string { return was ?? role ?? ''; }
  // What rooms of a tradition go without, among the rooms there are and by the ways there are: of a place as it is
  // made, a mistake; of one that something has befallen, given those that still stand, where to look.
  missing(place: Standing): Want[] {
    const here = new Set(place.places.map(r => r.id)), ways = place.ways.filter(w => here.has(w.a) && here.has(w.b));
    return place.places.filter(r => r.tradition !== undefined).flatMap(room =>
      Object.entries(this.wants(room.tradition!, room))
        .map(([what, wish]) => ({ what, ...PlaceTraditions.lying(wish) }))
        .filter(want => !this.has({ ...place, ways }, room, want))
        .map(want => ({ by: room.id, role: this.role(room), ...want })));
  }
  private has({ entry, places, ways }: Standing, room: Room, want: Lying & { what: string }): boolean {
    const { what, within, lies, past, round } = want;
    const near = within === undefined ? undefined : GraphReach.near(ways, [room.id], within);
    const those = places.filter(r => this.gives(r.tradition, this.role(r)).includes(what) && (!near || near.has(r.id))
      && (!lies || lies === (r.depth > room.depth ? 'below' : r.depth < room.depth ? 'above' : 'level'))
      && (round === undefined || round === this.round(ways, r.id)));
    return those.length > 0 && (!past || this.passed({ entry, ways }, room.id, new Set(those.map(r => r.id))));
  }
  // Whether a room is on a way round: two of those beside it are still joined where it is shut.
  private round(ways: readonly Way[], id: string): boolean {
    const beside = [...new Set(ways.filter(w => (w.a === id) !== (w.b === id)).map(w => w.a === id ? w.b : w.a))];
    const open = ways.filter(w => w.opens !== 'found' && w.a !== id && w.b !== id);
    return beside.some((x, i) => {
      const near = GraphReach.near(open, [x]);
      return beside.slice(i + 1).some(y => near.has(y));
    });
  }
  // Whether nobody comes to a room but by one of some others.
  private passed({ entry, ways }: Pick<PlaceGraph, 'entry'> & { ways: readonly Way[] }, to: string,
    those: ReadonlySet<string>): boolean {
    if (those.has(entry)) { return true; }
    const round = ways.filter(w => w.opens !== 'found' && !those.has(w.a) && !those.has(w.b));
    return !GraphReach.near(round, [entry]).has(to);
  }
  // Which traditions a place might be of, for whoever is not told: those under which none of its rooms would go
  // without. Its rooms are read in each as if they had been built in it.
  could(place: Standing): string[] {
    return this.names.filter(tradition =>
      !this.missing({ ...place, places: place.places.map(r => ({ ...r, tradition })) }).length);
  }
}
