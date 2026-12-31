// Layer: the generic player (presentation). Knows no setting; reads the glance and the screen the engine made.
import type { RegionChart, Screen } from './screen-types';
import type { Glance } from './glance-types';
import type { Choice } from './choice-list';
import { MapRows, type MapRow } from './map-rows';
import { LandCrossing } from './land-crossing';

type Land = NonNullable<RegionChart['land']>;
type Planned = NonNullable<Screen['destinations']>[number];
// A hex or a place chosen on the map: what it is called, the plan the screen lays for it, whether the company is
// there already, and the engine's row that sets out for it, if there is any way to.
export interface MapWay { cell?: string; name: string; d?: Planned; here: boolean; go?: Choice; minutes?: number }

// Every way the map sets out by, the engine's (OR-7610): a place's journey (MapRows), the plan the screen lays, the way
// into the next hex, across the open country to a hex or a place shown, striking out toward a hex not yet made out,
// and setting out from inside a town or a site said as leaving it. The page's map had composed the last five itself
// (MapView.step, across, toward, leaving), its own `travel:` commands in its own words, which neither the terminal nor
// the runner offered; every client now reads them here.
export class MapWays {
  // The way to a hex (hex:<n>) or a place chosen.
  static of(screen: Screen, chosen: string, glance?: Glance): MapWay {
    return MapWays.among(screen, chosen, glance ? MapRows.of(glance, screen) : []);
  }
  // The same, among the map's rows worked out already (MapRows.of), as a client asking of many hexes has them.
  static among(screen: Screen, chosen: string, rows: readonly MapRow[]): MapWay {
    const region = screen.region!, land = region.land!, cell = /^hex:(\d+)$/.exec(chosen)?.[1];
    const id = cell !== undefined ? MapWays.on(land, Number(cell)) : chosen;
    // The engine's row of the map's for a place, but the way into a place on the company's own stretch, which the
    // card's Enter has and is no journey.
    const area = region.within[id] ?? id, row = rows.find(r => r.place === id && !r.close);
    const name = cell !== undefined ? MapWays.ground(land, Number(cell), region)
      : region.areas.find(a => a.id === chosen)?.name ?? land.marks.find(m => m.id === chosen)?.name ?? row?.name
        ?? chosen;
    // The place itself before what it lies in: a keep in a fen is set out for, not the fen.
    const plans = [...screen.destinations ?? [], ...screen.roads ?? [], ...screen.around ?? [],
      ...screen.mapped ?? []];
    const d = plans.find(x => x.id === id) ?? plans.find(x => x.id === area);
    const mark = land.marks.find(m => m.id === chosen), within = region.areas.find(a => a.here)?.id === area;
    // A place the company is inside is where it is, never set out for (round 8, N).
    const inside = screen.path.some(p => p.id === id);
    const here = inside || (cell !== undefined ? land.here === Number(cell) || (!land.tracts && within)
      : mark ? mark.here : within);
    const go = inside ? undefined : row ? MapWays.leaving(screen, MapWays.played(row), here)
      : d ? MapWays.leaving(screen, MapWays.journey(d), here) : here ? undefined
        : MapWays.unplanned(screen, { id, cell, name, ...mark ? { mark: mark.id } : {} });
    return { ...cell !== undefined ? { cell } : {}, name, ...d ? { d } : {}, here, ...go ? { go } : {},
      ...row ? { minutes: row.minutes } : {} };
  }
  // Where no journey is planned: the way into the next hex; across the country to a place shown, only as the engine
  // allows (LandCrossing: never to one in the company's own hex, the owner's player report, 12 November), or to a hex;
  // else toward a hex not made out.
  private static unplanned(screen: Screen, at: { id: string; cell?: string; name: string; mark?: string }):
    Choice | undefined {
    const land = screen.region!.land!, { cell, name } = at, step = MapWays.step(screen, at.id, cell);
    if (step) { return step; }
    if (at.mark) {
      const across = land.across?.[at.mark];
      return across ? MapWays.travel(across.slice('travel:'.length), `Go across country to ${name}`) : undefined;
    }
    return MapWays.across(land, cell, name)
      ?? (cell !== undefined ? MapWays.toward(land, Number(cell), name) : undefined);
  }
  // Every way the map sets out by from here, a row each, for a client with no board to choose on (the terminal, the
  // runner): each place on the land, each hex the company knows and the ring of country glimpsed beyond, in the
  // engine's words; one row a place or hex chosen (two may set out by one command: toward a hex beyond, by the
  // nearest).
  static all(screen: Screen, glance?: Glance): { chosen: string; go: Choice }[] {
    const land = screen.region?.land;
    if (!land) { return []; }
    const known = new Set(land.known), ring = land.known.flatMap(c => MapWays.neighbours(c, land.width, land.height))
      .filter(c => !known.has(c));
    const chosen = [...land.marks.map(m => m.id), ...[...new Set([...land.known, ...ring])].map(c => `hex:${c}`)];
    const rows = glance ? MapRows.of(glance, screen) : [];
    return chosen.flatMap(c => {
      const go = MapWays.among(screen, c, rows).go;
      return go?.command && !go.disabled ? [{ chosen: c, go }] : [];
    });
  }
  // A journey the screen lays, as it is set out on.
  static journey(d: Planned): Choice {
    return { id: `travel:${d.id}`, label: `Set out ${d.toward ? 'toward' : 'for'} ${d.name}`, tone: 'way',
      command: `travel:${d.id}`, minutes: d.minutes, ...d.shut ? { disabled: d.shut } : {} };
  }
  private static played(r: MapRow): Choice {
    return { id: r.row.id, label: r.row.label, tone: 'way', command: r.row.does!,
      ...r.row.shut ? { disabled: r.row.shut } : {} };
  }
  private static travel(to: string, label: string): Choice {
    return { id: `travel:${to}`, label, tone: 'way', command: `travel:${to}` };
  }
  // Set out from inside a town or a site, the company leaves where it is (the owner's play of 10 November); set out
  // for the ground a site stands on, from within it, is leaving it (round 8, N).
  static leaving(screen: Screen, go: Choice, here = false): Choice {
    const inside = screen.place.kind === 'room' && screen.path.some(p => ['settlement', 'site'].includes(p.kind));
    const site = here ? screen.path.findLast(p => p.kind === 'site') : undefined;
    if (site) { return { ...go, label: `Leave ${site.name}` }; }
    const then = `${go.label.charAt(0).toLowerCase()}${go.label.slice(1)}`;
    return inside ? { ...go, label: `Leave ${screen.place.name} and ${then}` } : go;
  }
  // A way from where the company stands into the hex chosen, or to the place chosen (Passages.crosses), set out on as
  // any journey is, leg by leg (Travel.go): the way's own command had crossed with no journey (the travel-contract
  // review, 9 November).
  private static step(screen: Screen, id: string, cell?: string): Choice | undefined {
    const e = screen.exits.find(x => x.crosses && !x.blocked
      && (x.destination.id === id || (cell !== undefined && x.cell === Number(cell))));
    return e ? MapWays.travel(e.destination.id, `Go to ${e.destination.name.replace(/^The /, 'the ')}`) : undefined;
  }
  // Where no way is known, across the open country to the hex: one known, or one with something on it not yet made
  // out; never into the sea or a lake (the navigation review).
  private static across(land: Land, cell: string | undefined, name: string): Choice | undefined {
    const n = Number(cell), near = land.marks.some(m => m.cell === n && m.state === 'unknown');
    if (!land.tracts || cell === undefined || !(land.known.includes(n) || near) || !MapWays.walkable(land, n)) {
      return undefined;
    }
    const id = land.goes?.[n];
    return id ? MapWays.travel(id, `Go across country to ${name}`) : undefined;
  }
  // A hex not yet made out (the owner, 15 November): the company strikes out toward it, to the known ground nearest
  // it that is nearer than where it stands.
  private static toward(land: Land, cell: number, name: string): Choice | undefined {
    if (!land.tracts || !MapWays.walkable(land, cell)) { return undefined; }
    const best = land.known.filter(n => land.goes?.[n] && MapWays.walkable(land, n) && n !== land.here)
      .sort((a, b) => MapWays.apart(land.width, a, cell) - MapWays.apart(land.width, b, cell))[0];
    const here = land.here ?? best;
    if (best === undefined || here === undefined
      || MapWays.apart(land.width, best, cell) >= MapWays.apart(land.width, here, cell)) { return undefined; }
    return MapWays.travel(land.goes![best]!, `Strike out toward ${name}`);
  }
  // How far apart two hexes lie, by their centres on a land of offset rows.
  private static apart(W: number, a: number, b: number): number {
    const [ax, ay] = MapWays.centre(W, a), [bx, by] = MapWays.centre(W, b);
    return Math.hypot(ax - bx, ay - by);
  }
  private static centre(W: number, n: number): readonly [number, number] {
    return [n % W + (Math.floor(n / W) % 2 ? .5 : 0), Math.floor(n / W) * .866];
  }
  // What a hex is gone to as: its stretch of open country, or on an authored land the place whose block it lies in.
  static on(land: Land, cell: number): string { return land.goes?.[cell] ?? `hex:${cell}`; }
  // Whether a hex is land to walk: the sea and the lakes have no stretch of country.
  static walkable(land: Pick<Land, 'cover'>, cell: number): boolean { return LandCrossing.walkable(land, cell); }
  // A hex of open country, by its land, and where it lies from the nearest town within a day or so (the owner, OWN-47).
  static ground(land: Land, cell: number, region?: RegionChart): string {
    const ground = MapWays.grounds[land.cover[cell] ?? '.'] ?? 'open fields', W = land.width;
    const near = (region?.areas ?? []).filter(a => a.kind === 'settlement')
      .map(a => ({ a, by: Math.hypot(a.x - cell % W, a.y - Math.floor(cell / W)) })).sort((x, y) => x.by - y.by)[0];
    if (!near || near.by === 0 || near.by > 5) { return ground; }
    return `${ground} ${MapWays.bearing(cell % W - near.a.x, Math.floor(cell / W) - near.a.y)} of ${near.a.name}`;
  }
  private static readonly grounds: Record<string, string> = { '~': 'the sea', o: 'water', ',': 'wet ground',
    '.': 'open fields', w: 'woodland', h: 'open heath', f: 'the fellside', p: 'the heights' };
  private static bearing(dx: number, dy: number): string {
    const ways = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
    return ways[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]!;
  }
  // The hexes beside one, on a land of offset rows (as the board draws them).
  private static neighbours(i: number, W: number, H: number): number[] {
    const x = i % W, y = Math.floor(i / W), d = y % 2 ? MapWays.odd : MapWays.even;
    return d.map(([dx, dy]) => [x + dx, y + dy] as const).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H)
      .map(([a, b]) => b * W + a);
  }
  private static readonly even: readonly (readonly [number, number])[] = [[-1, 0], [1, 0], [-1, -1], [0, -1],
    [-1, 1], [0, 1]];
  private static readonly odd: readonly (readonly [number, number])[] = [[-1, 0], [1, 0], [0, -1], [1, -1], [0, 1],
    [1, 1]];
}
