import { LandCrossing } from './land-crossing';
import { LandWalk } from './land-walk';
import { Spatial, type Entity, type LandChart } from 'kyr-lang';
import type { WayInfo } from '../process';
import type { Knowing, RegionChart } from './screen-types';

type Land = NonNullable<RegionChart['land']>;
// What the company has looked out over (see RegionTracts): the stretches of open country it surveyed, those it
// surveyed with the eye of someone who knows how to look (or a glass), and those it looked out from in haze.
export interface Surveys { surveyed: string[]; well: string[]; dim: string[] }
// What the company knows of a country, for its map: where it has been; the places it has been told of, and of those
// the ones it has seen from afar (from high ground, or looking out over the country); the ways whose course it was
// told (see ChartModel.routes); what it has looked out over; and the ways it has been to both ends of.
export interface Seen { visited: Set<string>; told: string[]; sighted?: string[]; routes?: string[]; surveys?: Surveys;
  walked?: readonly Walked[] }
// A way the company has been to both ends of.
export interface Walked { passage: string; from: string; to: string }

// A region's land as the company knows it, for its map: the cells it has seen, where each place it knows of stands on
// them and how much it knows of it, the wild country it has been into or knows of, and the course each known way
// takes over the land. Drawn from the region's chart and what the company has walked, seen and heard, never from
// anything it has not.
export class LandModel {
  // ways: the places each is joined to, where they are known (see stands). doors: the hex that the way into each site
  // opens from (HexBoundary.doorways), by which a site that the chart does not draw stands where it is gone into.
  constructor(private readonly chart: LandChart, private readonly entities: Map<string, Entity>,
    private readonly ways?: ReadonlyMap<string, readonly string[]>,
    private readonly doors?: ReadonlyMap<string, number>) {}
  // A stretch of a country's open country (see RegionTracts), by its id.
  static readonly tract = /__t\d+$/;
  // How far the eye goes from a stretch looked out from, by its land: from the heights far, from a wood or a fen
  // hardly past the next stretch.
  static readonly sight: Record<string, number> = { p: 4, f: 3, h: 3, '.': 2, w: 1, ',': 1 };
  // The cell a place stands at: its own, or else its site's, its settlement's or its wild country's.
  cell(id: string): number | undefined {
    return Spatial.ancestry(this.entities, id).map(e => this.chart.places[e.id] ?? this.doors?.get(e.id))
      .find(c => c !== undefined);
  }
  // The place that stands for one on the land: itself, or the site, settlement or wild country it lies in.
  // A place told of that stands in wild country (a bridge on the road a father went out by) is marked as itself, not
  // lost in the stretch of country it lies in; a place only walked through there is not, or every room would be one.
  private told(id: string, heard: Set<string>): Entity | undefined {
    const own = this.entities.get(id), area = this.marked(id);
    const lost = this.chart.roads[id] !== undefined && area?.id !== id
      || !!area && area.id !== id && LandModel.areas.includes(area.space?.kind ?? '');
    return heard.has(id) && own?.space && lost && !LandModel.areas.includes(own.space.kind) ? own : undefined;
  }
  private marked(id: string): Entity | undefined {
    return Spatial.ancestry(this.entities, id).find(e => this.chart.places[e.id] !== undefined);
  }
  // The cells a way runs over. Along a road, the half of it from the end the company would set out from (or all of
  // it, to a march-stone at its far end); a path or a track, from one end straight to the other, or to the road it
  // meets.
  // An authored region's ways are roads of their own, by the way's name (see AuthoredLand).
  course(from: string, to: string, passage?: string): { course: number[]; road: boolean } | undefined {
    const own = passage ? this.chart.roads[passage] : undefined;
    if (own?.length) { return { course: this.cell(from) === own[0] ? own : [...own].reverse(), road: true }; }
    const roads = this.chart.roads, r = roads[from] ? from : roads[to] ? to : undefined;
    if (!r) {
      const a = this.cell(from), b = this.cell(to);
      return a !== undefined && b !== undefined && a !== b ? { course: [a, b], road: false } : undefined;
    }
    const cells = roads[r]!, other = this.cell(r === from ? to : from);
    if (other === undefined || !cells.length) { return undefined; }
    const near = cells.reduce((best, c, i) => this.apart(c, other) < this.apart(cells[best]!, other) ? i : best, 0);
    if (cells[near] !== other) { return { course: [other, cells[near]!], road: false }; }
    if (near !== 0 && near !== cells.length - 1) { return undefined; }
    // As far as the way room, where the road has one (its crossing, or its middle), else to its far end.
    const run = near === 0 ? cells : [...cells].reverse(), room = run.indexOf(this.chart.rooms?.[r] ?? -1);
    return { course: this.chart.places[r] !== undefined ? run : run.slice(0, room >= 0 ? room + 1
      : Math.ceil(run.length / 2)), road: true };
  }
  private apart(a: number, b: number): number {
    const w = this.chart.width;
    return Math.hypot(a % w - b % w, Math.floor(a / w) - Math.floor(b / w));
  }
  // The land the company knows: around every settlement it has been to, along every road it has walked and every
  // part of wild country it has crossed (as far as one sees from a road, a couple of cells either side: a map of only
  // the road's own cells had been fog with a thread through it), what it has explored, where each place it has seen
  // stands, and the course of each way whose course it knows (walked, or told it: a guide's directions, or the roads
  // and paths of a country one who knows the lie of it knows as from a map). A place only heard of is on the map, but
  // not the land about it nor the way to it (the owner's corrections of 2026-10-29: hearsay had drawn the land under
  // every place named and the whole of every road to it). The country's roads are drawn where the land is known.
  // Where the company stands is marked on it after (see placed).
  land(seen: Seen, ways: WayInfo[], areas: RegionChart['areas']): Omit<Land, 'here' | 'across'> {
    const chart = this.chart, visited = seen.visited, known = this.known(seen);
    const routed = new Set([...seen.routes ?? [], ...ways.filter(w => visited.has(w.from) && visited.has(w.to))
      .map(w => w.passage)]);
    const sighted = this.sighting(seen);
    // Heard of: what was told, the far end of a known way from somewhere been (the next town down the road), and the
    // ends of the ways whose course is known (with wayfinding, the country as from a map). A country whose roads its
    // folk know is not therefore on the map whole (the owner, 3 November: the world map started mostly revealed,
    // every march-stone and province gate at the far end of the home country's roads).
    const heard = new Set([...ways.filter(w => visited.has(w.from) || visited.has(w.to) || routed.has(w.passage))
      .flatMap(w => [w.from, w.to]), ...seen.told]);
    const passages = new Set(ways.map(w => w.passage));
    const roads = Object.fromEntries(Object.entries(chart.roads).filter(([way]) => visited.has(way) || heard.has(way)
      || passages.has(way)));
    const placed = this.marks({ visited, sighted, heard }), towns = this.towns(areas, known);
    const marks = [...placed, ...this.unmade(new Set([...placed.map(m => m.cell),
      ...Object.keys(towns).map(t => this.chart.places[t])]), known)];
    const named = new Set([...areas.map(a => a.id), ...placed.map(m => m.id)]);
    return { width: chart.width, height: chart.height, cover: chart.cover,
      rivers: chart.rivers.map((r, i) => LandModel.drawn(chart, r, i)), roads,
      known: [...known].sort((a, b) => a - b), marks, towns, zones: this.zones(areas, known),
      glosses: Object.fromEntries(Object.entries(chart.glosses ?? {}).filter(([id]) => named.has(id))),
      ...chart.blocks ? { blocks: chart.blocks } : {}, ...this.tracts(), goes: this.goes() };
  }
  // The land with where the company stands on it: its cell, each mark it stands within, and the places across the
  // country from there (see LandCrossing), on a land drawn without them (see land).
  placed(land: Omit<Land, 'here' | 'across'>, here: string): Land {
    const line = new Set(Spatial.ancestry(this.entities, here).map(e => e.id));
    const { width, height, cover, rivers, roads, known, marks, ...rest } = land;
    const out = { width, height, cover, rivers, roads, known, ...this.at(here),
      marks: marks.map(m => line.has(m.id) ? { ...m, here: true } : m), ...rest };
    const across = LandCrossing.of(out);
    return Object.keys(across).length ? { ...out, across } : out;
  }
  // The cells of the land the company knows: what it has stood in or beside, sighted or looked out over, and along
  // every road it has walked. A way it was told the course of (a guide's directions, a country's roads known as from a
  // map) is its route on the map, not the land along it (the owner, 4 November: too much was revealed by hearing of
  // things). What the map draws as known, and what a journey plans over as known (see Overland).
  // And along each way it has been to both ends of (tracks), so that what it knows is joined from where it set out to
  // where it came (OR-10760).
  known(seen: Pick<Seen, 'visited' | 'sighted' | 'surveys' | 'walked'>): Set<number> {
    const visited = seen.visited, known = this.explored(visited, seen.surveys);
    for (const id of [...visited].filter(v => !LandModel.tract.test(v))) { this.about(id, known); }
    for (const id of this.sighting(seen)) {
      const at = this.cell(id);
      if (at !== undefined) { known.add(at); }
    }
    for (const [way, cells] of Object.entries(this.chart.roads)) {
      if (visited.has(way)) { for (const c of cells) { known.add(c); } }
    }
    this.tracks(seen.walked ?? [], known);
    return this.across(known);
  }
  // The hexes a way walked goes over and those either side, as of a road: a trail through a wood goes from landmark to
  // landmark in one leg, up to seven hexes, and only its two ends had been lit, the country between them dark (the
  // owner, 28 December: "leaving gaps between the source and destination -- so how did we actually get there?"). Under
  // the ground, the hexes alone.
  private tracks(walked: readonly Walked[], known: Set<number>): void {
    for (const way of walked) {
      const reach = [way.from, way.to].every(id => this.entities.get(id)?.space?.shelter === 'underground') ? 0 : 1;
      for (const c of this.over(way)) { this.reveal(c, reach, known); }
    }
  }
  // The hexes of a way, one end to the other: its course, and the hexes between where the course jumps.
  private over({ passage, from, to }: Walked): number[] {
    if (!this.footed(from) || !this.footed(to)) { return []; }
    const { course } = this.course(from, to, passage) ?? { course: [] };
    return course.flatMap((c, i) => i ? [...LandWalk.between(this.chart, course[i - 1]!, c), c] : [c]);
  }
  // Whether a place stands somewhere of its own on the land, or along a road: not a room of wild country with no hex
  // (cell gives the middle of the wild it lies in).
  private footed(id: string): boolean {
    return !!this.chart.roads[id] || this.chart.places[id] !== undefined
      || (this.cell(id) !== undefined && this.marked(id)?.space?.kind !== 'wilderness');
  }
  // Water is seen across: from its shore, a lake or the sea as far as it goes, two stretches further. A journey that
  // met a lake had found it a stretch at a time, and turned aside at each (c3, the way to the Works: OR-35).
  private across(known: Set<number>): Set<number> {
    let edge = [...known].filter(c => this.water(c));
    for (let step = 0; step < LandModel.overWater && edge.length; step++) {
      edge = edge.flatMap(c => this.round(c)).filter(c => this.water(c) && !known.has(c));
      for (const c of edge) { known.add(c); }
    }
    return known;
  }
  static readonly overWater = 2;
  private water(cell: number): boolean { return LandCrossing.water.has(this.chart.cover[cell] ?? '.'); }
  private sighting(seen: Pick<Seen, 'visited' | 'sighted'>): Set<string> {
    return new Set([...seen.sighted ?? [], ...this.found(seen.visited)]);
  }
  // The land about a place been to: the six stretches about a settlement, a road's or a wild country's either side
  // of it, an authored area's own stretch. One ring, not three: the rest is found by going there or looking out from
  // somewhere high (the owner, 1 November: "only illuminate the surrounding six hexes from where you start").
  private about(id: string, known: Set<number>): void {
    const chart = this.chart, area = this.marked(id), at = this.cell(id);
    // A road walked, along its length; a stretch of wild country, only where the company stood in it (the edge of a
    // wood had lit the whole wood: the owner, 4 November, only the hexes the company has been beside).
    for (const c of chart.roads[id] ?? []) { this.reveal(c, 1, known); }
    if (at !== undefined) { this.reveal(at, 1, known); }
    for (const c of (area && chart.blocks?.[area.id]) ?? []) { this.reveal(c, 1, known); }
  }
  // The stretches of open country known by exploring: each walked, with those about it; about each looked out from,
  // as far as its land lets the eye go, one stretch further for someone who knows how to look, one only in haze.
  static readonly lookout = 2;
  explored(visited: Set<string>, surveys?: Surveys): Set<number> {
    const chart = this.chart, known = new Set<number>();
    for (const id of [...visited].filter(v => LandModel.tract.test(v))) {
      const c = chart.places[id];
      if (c !== undefined) { this.reveal(c, 1, known); }
    }
    const well = new Set(surveys?.well ?? []);
    for (const id of surveys?.surveyed ?? []) {
      const c = chart.places[id];
      // A hex or two about where the company stands, and no further (the owner, 26 November, OR-1253).
      if (c !== undefined) {
        this.reveal(c, Math.min(LandModel.lookout, (LandModel.sight[chart.cover[c] ?? '.'] ?? 2) + (well.has(id) ? 1 : 0)), known);
      }
    }
    for (const id of surveys?.dim ?? []) {
      const c = chart.places[id];
      if (c !== undefined) { this.reveal(c, 1, known); }
    }
    return known;
  }
  // Where a place of wild country with no cell of its own stands: by the nearest place joined to it that has one (the
  // floor of a ruin by the ruin's door), not at the middle of the wild country it lies in. A floor among the rubble
  // had been marked three hexes off, where its wood is drawn, and the way to it went eight to its ruin's door and
  // jumped back (the owner, 16 November: "bringing me somewhere completely unrelated"; OR-35).
  private stands(id: string): number | undefined {
    if (!this.ways || this.marked(id)?.space?.kind !== 'wilderness') { return undefined; }
    const seen = new Set([id]);
    for (let ring = [id], step = 0; ring.length && step < 6; step++) {
      ring = ring.flatMap(r => this.ways!.get(r) ?? []).filter(n => !seen.has(n) && !!seen.add(n));
      const at = ring.map(n => this.chart.places[n]).find(c => c !== undefined);
      if (at !== undefined) { return at; }
    }
    return undefined;
  }
  // What stands on a stretch walked is found there, whether or not it could be seen from afar (a cave, a clearing, a
  // ruin), and seen for what it is.
  private found(visited: Set<string>): string[] {
    const walked = new Set([...visited].filter(v => LandModel.tract.test(v)).map(v => this.chart.places[v]));
    return Object.entries(this.chart.places).filter(([id, c]) => walked.has(c) && !LandModel.tract.test(id)
      && ['room', 'site'].includes(this.entities.get(id)?.space?.kind ?? '')).map(([id]) => id);
  }
  // Where a journey to each cell goes, as the engine knows its places (the map reads it, and builds no id and projects
  // nothing of its own: the architecture review's P0): the stretch of open country on it; on an authored land, the
  // place whose block it lies in, or between the author's places the nearest of them. A chart's own, worked out once:
  // the nearest block of every cell had been measured again at every page (0.7 s of two days' waiting in Ombra,
  // Mission 21's profile), and the chart never changes.
  private static readonly going = new WeakMap<LandChart, Readonly<Record<number, string>>>();
  private goes(): Readonly<Record<number, string>> {
    const kept = LandModel.going.get(this.chart);
    if (kept) { return kept; }
    const out = Object.freeze(this.nearest());
    LandModel.going.set(this.chart, out);
    return out;
  }
  private nearest(): Record<number, string> {
    const chart = this.chart, out: Record<number, string> = {};
    for (const [id, cell] of Object.entries(chart.places)) { if (LandModel.tract.test(id)) { out[cell] = id; } }
    const blocks = Object.entries(chart.blocks ?? {}).filter(([, cells]) => cells.length);
    if (!blocks.length) { return out; }
    for (let cell = 0; cell < chart.width * chart.height; cell++) {
      if (out[cell] !== undefined) { continue; }
      const by = blocks.map(([id, cells]) => ({ id,
        d: cells.reduce((a, c) => Math.min(a, LandModel.apart(chart.width, c, cell)), Infinity) }));
      out[cell] = by.sort((a, b) => a.d - b.d)[0]!.id;
    }
    return out;
  }
  private static apart(width: number, a: number, b: number): number {
    return Math.hypot(a % width - b % width, Math.floor(a / width) - Math.floor(b / width));
  }
  // The id each stretch of open country is known by, but for its cell, for the map to go to one.
  private tracts(): { tracts?: string } {
    const one = Object.keys(this.chart.places).find(id => LandModel.tract.test(id));
    return one ? { tracts: one.replace(/\d+$/, '') } : {};
  }
  // Where the company is: at its place's cell, or on a road, halfway along it; nowhere, when it is lost in wild
  // country (a place there with no cell of its own).
  private at(here: string): { here?: number; ground?: string } {
    // An authored region's land knows each stretch of it whole (see AuthoredLand): nobody is lost on it.
    // Inside a site there is not lost: its rooms are at the site's cell (in Lapisrecs's long gallery the map had put
    // the company nowhere, and offered a journey to Lapisrecs: round 8, N), its ground before the wild it stands in.
    const site = Spatial.ancestry(this.entities, here).find(e => e.space?.kind === 'site');
    const lost = !this.chart.blocks && this.chart.places[here] === undefined && !site
      && this.marked(here)?.space?.kind === 'wilderness';
    const road = this.chart.roads[here], c = lost ? undefined
      : (site ? this.ground(site) : undefined) ?? this.cell(here) ?? this.chart.rooms?.[here]
        ?? road?.[Math.floor(road.length / 2)];
    const ground = site && this.chart.grounds?.[site.id];
    return c === undefined ? {} : { here: c, ...ground ? { ground } : {} };
  }
  // The cell of the country a site stands in: the place on the land outside its door, which bears its name, in the same
  // stretch of country; else any place of that stretch. Underground in Neblalac the map had put the company by
  // Mossminster, the first place of the wild it stands in, and offered "Journey to Neblalac, 1 minute" (round 11, T).
  private ground(site: Entity): number | undefined {
    const own = this.chart.grounds?.[site.id], door = this.doors?.get(site.id);
    if (own === undefined && door !== undefined) { return door; }
    const near = Object.keys(this.chart.places).filter(p => this.entities.get(p)?.space?.parent === site.space?.parent);
    const id = own ?? near.find(p => this.entities.get(p)?.name === site.name) ?? near[0];
    return id === undefined ? undefined : this.chart.places[id];
  }
  // Each place on the land the company knows of that is not a settlement or a stretch of wild country (a landmark in
  // a wood, a site, a march-stone), by how much it knows of it: been to, seen, or only heard of. A site is one mark,
  // however many rooms of it are known.
  private marks(of: { visited: Set<string>; sighted: Set<string>; heard: Set<string> }): Land['marks'] {
    const rows = new Map<string, Land['marks'][number]>(), rank: Knowing[] = ['unknown', 'heard', 'seen', 'visited'];
    for (const id of [...of.visited, ...of.sighted, ...of.heard].filter(x => !LandModel.tract.test(x))) {
      const e = this.told(id, of.heard) ?? this.marked(id);
      if (!e?.space || LandModel.areas.includes(e.space.kind)) { continue; }
      const state = of.visited.has(id) ? 'visited' : of.sighted.has(id) ? 'seen' : 'heard', row = rows.get(e.id);
      if (row && rank.indexOf(row.state) >= rank.indexOf(state)) { continue; }
      // What it is, where the country's folk would say it (a barrow, a cave), even of a place only heard of: a "?" on
      // the map had told nothing of what was there (the owner, 4 November).
      const kind = this.chart.kinds?.[e.id] ?? (state === 'heard' ? 'place' : this.kind(e));
      // A stretch of road is marked where the company is when on it, at its crossing or half way along: "Your father
      // went out by the bridge over the Nûrrant" had named a bridge the map could not show.
      const road = this.chart.roads[e.id];
      const cell = this.chart.places[e.id] ?? this.stands(e.id) ?? this.cell(e.id)
        ?? this.chart.rooms?.[e.id] ?? road?.[Math.floor(road.length / 2)];
      if (cell === undefined) { continue; }
      const sign = this.chart.signs?.[e.id], form = this.chart.forms?.[e.id];
      rows.set(e.id, { id: e.id, name: e.name, cell, kind, visited: state === 'visited', here: false, state,
        ...sign ? { sign } : {}, ...form ? { form } : {} });
    }
    return this.outdoors([...rows.values()]);
  }
  // Without the rooms of a site that the chart does not draw, where the place its way in opens from is marked: every
  // room come to of a temple out in the creeks had been a mark of its own about the hex (OR-13880).
  private outdoors(rows: Land['marks']): Land['marks'] {
    const placed = new Set(rows.filter(m => this.chart.places[m.id] !== undefined).map(m => m.cell));
    return rows.filter(m => this.chart.places[m.id] !== undefined || !placed.has(m.cell)
      || !Spatial.ancestry(this.entities, m.id).some(e => this.doors?.has(e.id)));
  }
  // A site standing on the known land, or a hex beyond it, that the company knows nothing of (a ruin, a tower, a
  // cave): something there, not made out, one to a hex where nothing it knows of stands (no town, no place). Not
  // the edges of wild country, its landmarks nor the march-stones, which are the land's own and found by going there.
  // Known by its hex alone (unmade:<cell>), not by what it is, so that neither the map nor the way there gives away
  // its name.
  private unmade(marked: Set<number | undefined>, known: Set<number>): Land['marks'] {
    const near = new Set([...known].flatMap(c => [c, ...this.round(c)]));
    const cells = new Set(Object.entries(this.chart.places).filter(([id, c]) => near.has(c) && !marked.has(c)
      && LandModel.site(this.entities.get(id))).map(([, c]) => c));
    // Seen at the edge of what is known by its shape (a tower, a mound), not by its name: its kind on the map, not a
    // "?" (the owner, 4 November).
    const kinds = new Map(Object.entries(this.chart.places)
      .flatMap(([id, c]) => this.chart.kinds?.[id] ? [[c, this.chart.kinds[id]!] as const] : []));
    return [...cells].sort((a, b) => a - b).map(cell => ({ id: `${LandModel.unmade.id}${cell}`,
      name: kinds.has(cell) ? `${/^[aeiou]/.test(kinds.get(cell)!) ? 'an' : 'a'} ${kinds.get(cell)}, not yet made out`
        : LandModel.unmade.name, cell, kind: kinds.get(cell) ?? 'unknown', visited: false, here: false, state: 'unknown' as const }));
  }
  static readonly areas = ['settlement', 'wilderness'];
  static readonly unmade = { id: 'unmade:', name: 'something not yet made out' };
  // How much the company knows of each town on the land: been to; seen, from afar or with the country about it known;
  // else only heard of, a name where it is said to stand (as of every other place: see marks).
  private towns(areas: RegionChart['areas'], known: Set<number>): Record<string, Knowing> {
    return Object.fromEntries(areas.filter(a => a.kind === 'settlement').map(a => {
      const c = this.chart.places[a.id] ?? a.y * this.chart.width + a.x;
      return [a.id, a.visited ? 'visited' : known.has(c) ? 'seen' : 'heard'];
    }));
  }
  // The six cells about a cell, the land set out in hexes, every other row half a cell to the east (as RegionTracts).
  private round(cell: number): number[] { return LandModel.round(this.chart, cell); }
  static round(chart: Pick<LandChart, 'width' | 'height'>, cell: number): number[] {
    const { width: W, height: H } = chart, x = cell % W, y = Math.floor(cell / W);
    const steps = y % 2 ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]]
      : [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
    return steps.map(([dx, dy]) => [x + dx!, y + dy!]).filter(([a, b]) => a! >= 0 && b! >= 0 && a! < W && b! < H)
      .map(([a, b]) => b! * W + a!);
  }
  // A site: a work, or one of the country's ruins, towers and caves, known by its look until its name is learned
  // (a room of its wild country seen as a square doorway in a hillside until it is named: see RegionSites).
  private static site(e?: Entity): boolean {
    return !!e?.space && !LandModel.areas.includes(e.space.kind) && (e.space.kind === 'site' || !!e.alias);
  }
  // A site; a landmark of wild country (a room of a stretch of it that has parts on the land); or a stone, of a march
  // or of a road, which is no site for being known by its look until it is named.
  private kind(e: Entity): string {
    if (this.chart.roads[e.id]) { return 'stone'; }
    if (LandModel.site(e)) { return 'site'; }
    if (e.space?.kind !== 'room') { return e.space?.kind ?? 'room'; }
    const parent = e.space.parent;
    return Object.keys(this.chart.parts).some(room => this.entities.get(room)?.space?.parent === parent) ? 'landmark' : 'stone';
  }
  // The wild country on the chart, with the cells of it the company knows, to write its name across.
  // A river as the map draws it: from where it rises to the water it runs into (see Drainage.spring).
  private static drawn(chart: LandChart, river: number[], i: number): number[] {
    const fall = chart.falls?.[i] ?? -1;
    return [...chart.springs?.[i] ?? [], ...river, ...fall >= 0 ? [fall] : []];
  }
  private zones(areas: RegionChart['areas'], known: Set<number>): Land['zones'] {
    return areas.filter(a => a.kind === 'wilderness').flatMap(a => {
      const cells = Object.entries(this.chart.parts).filter(([room]) => this.entities.get(room)?.space?.parent === a.id)
        .flatMap(([, part]) => part).filter(c => known.has(c));
      const form = a.form ? { form: a.form } : {};
      return cells.length ? [{ id: a.id, name: a.name, cells: [...new Set(cells)], ...form }] : [];
    });
  }
  private reveal(cell: number, reach: number, known: Set<number>) {
    const { width, height } = this.chart, x = cell % width, y = Math.floor(cell / width);
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) { known.add(ny * width + nx); }
      }
    }
  }
}
