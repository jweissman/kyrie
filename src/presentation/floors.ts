import { EntityIndex, Spatial, type Entity, type Module } from 'kyr-lang';
import { Depth } from '../topology/depth';
import type { FloorHolder, FloorsRead } from './campaign-reading';
import type { CompanyRecall } from './company-recall';
import type { KnownWays } from './known-ways';
import type { Screen } from './screen-types';
import { Words } from './words';

// A floor of a dungeon the company has come to (OR-13788, DR-628; the owner, 30 December: "much clearer indication of
// floors, end bosses, treasure caches, ways down etc"): which it is and its name, whether they stand on it, and what
// they know of it, each by its label: whoever leads there, its cache and its way down. Every client draws this row.
export interface FloorRow { id: string; n: number; site: string; title: string; here?: true; facts: [string, string][] }
// What the rows are made of: where the company is and has been, whoever the page shows beside it and whom it has seen
// before, the ways it knows, and how each floor's leader and cache stand (CampaignReading.floors), read only where a
// floor has been come to.
export interface FloorsKnown { here: string; visited: ReadonlySet<string>; present: readonly { id: string }[];
  read: () => FloorsRead & { ways: ReturnType<typeof KnownWays.every>; recall: Pick<CompanyRecall, 'sighted'> } }
// The places, and the floor each is on once it has been asked.
interface Places { byId: Map<string, Entity>; on: Map<string, Entity | undefined> }
interface Known extends ReturnType<FloorsKnown['read']>, Places { module: Module;
  now: Entity | undefined; visited: ReadonlySet<string>; beside: ReadonlySet<string> }

// The floors come to, from the top. What is not known yet is said to be not known, by the same words whatever it is:
// that a leader is not met, never who it is or whether one is left; that no way down is found, on the last floor as on
// any. Who leads and what tells of the cache is the author's (passages.kyr's leadsFloor and floorCache); a floor of a
// dungeon that declares neither has its name and its way down.
export class Floors {
  static readonly said = { leader: 'Leader', cache: 'Cache', down: 'Way down', unmet: 'not met yet',
    unfound: 'not found yet', found: 'found', beaten: 'beaten', stands: 'still standing' };
  static shown(module: Module, at: FloorsKnown): { floors?: FloorRow[] } {
    const { byId } = EntityIndex.of(module.entities), come = new Map<Entity, number>();
    const places: Places = { byId, on: new Map() };
    for (const id of [...at.visited, at.here]) {
      const n = Depth.level(module, id), floor = n === undefined ? undefined : this.floor(places, id);
      if (floor) { come.set(floor, n!); }
    }
    if (!come.size) { return {}; }
    const known: Known = { ...at.read(), ...places, module, now: this.floor(places, at.here), visited: at.visited,
      beside: new Set(at.present.map(p => p.id)) };
    return { floors: [...come].map(([floor, n]) => this.row(known, floor, n))
      .sort((a, b) => a.site.localeCompare(b.site) || a.n - b.n) };
  }
  // Whether the map is the plan of where they are, and not the country's: under the ground, and in a building whose
  // plan is kept.
  static planned({ place }: Pick<Screen, 'place'>): boolean { return !!place.underground || !!place.planned; }
  // The floor the company stands on, of a screen's.
  static here(screen: { floors?: FloorRow[] }): FloorRow | undefined { return screen.floors?.find(f => f.here); }
  // What is known of a floor in a line of prose; and the floor with it, for a client that prints it.
  static told(f: FloorRow): string { return `${f.facts.map(([k, v]) => `${k}: ${v}`).join('. ')}.`; }
  static line(f: FloorRow): string { return `${f.title}. ${this.told(f)}`; }
  // The floor a place is on, found once a reading: it is asked of both ends of every way known, for each floor come to.
  private static floor({ byId, on }: Places, id: string): Entity | undefined {
    if (!on.has(id)) { on.set(id, Spatial.ancestry(byId, id).find(e => e.space?.kind === 'level')); }
    return on.get(id);
  }
  private static row(known: Known, floor: Entity, n: number): FloorRow {
    const { said } = this, leaders = known.leaders.filter(l => l.floor === floor.id);
    const caches = known.caches.filter(c => c.floor === floor.id);
    return { id: floor.id, n, site: floor.space?.parent ?? '', title: `Floor ${n}, ${floor.name}`,
      ...floor === known.now ? { here: true as const } : {},
      facts: [...leaders.length ? [[said.leader, this.leaders(known, leaders)] as [string, string]] : [],
        ...caches.length ? [[said.cache, caches.some(c => this.found(known, c)) ? said.found
          : said.unfound] as [string, string]] : [],
        [said.down, this.down(known, floor, n)]] };
  }
  // Each of them met, by name, and whether they still stand; of the rest, that there is somebody not met yet.
  private static leaders(known: Known, leaders: FloorHolder[]): string {
    const { said } = this, met = leaders.filter(l => known.beside.has(l.id) || this.met(known, l));
    const named = met.map(l => `${l.name}, ${l.beaten ? said.beaten : said.stands}`);
    return [...named, ...!met.length ? [said.unmet] : met.length < leaders.length ? [`another ${said.unmet}`] : []]
      .join('; ');
  }
  // Seen before now, or beaten where the company has been, though it was in the dark.
  private static met(known: Known, who: FloorHolder): boolean {
    return known.recall.sighted(who.id) || who.beaten && known.visited.has(who.at ?? '');
  }
  // Told by a fact known; by the room it lies in, come to; or by whoever keeps it, beaten and with nothing of it left.
  private static found(known: Known, cache: FloorsRead['caches'][number]): boolean {
    const type = known.byId.get(cache.id)?.type;
    return type === 'place' ? known.visited.has(cache.id) : type === 'fact' ? cache.known
      : cache.beaten && !cache.laden && this.met(known, cache);
  }
  // The ways known from it to a floor further down: those that leave from one room said together, and one whose name is
  // its room's own ("the king's door") once.
  private static down(known: Known, floor: Entity, n: number): string {
    const { byId, ways, module } = known;
    const from = new Map<string, Set<string>>();
    for (const w of ways) {
      const to = this.floor(known, w.to);
      if (this.floor(known, w.from) !== floor || !to || to.space?.parent !== floor.space?.parent
        || (Depth.level(module, w.to) ?? 0) <= n) { continue; }
      const at = byId.get(w.from)?.name ?? '';
      from.set(at, (from.get(at) ?? new Set()).add(byId.get(w.passage)?.name ?? w.name));
    }
    const names = [...from].map(([at, called]) =>
      `${Words.listed([...called])}${at && !called.has(at) ? `, at ${at}` : ''}`);
    return names.length ? names.join('; ') : this.said.unfound;
  }
}
