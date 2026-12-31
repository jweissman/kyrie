import type { Screen } from './screen-types';
import type { Route } from './glance-types';
import { JourneyFold } from './journey-fold';
import { Typography } from './typography';
import type { Row } from './doable';
import { Floors } from './floors';
import { Surfaces } from './surfaces';
import { LandCrossing } from './land-crossing';

interface Journey { command: string; label: string; minutes: number; leaves?: true }

// Every journey that can be set out on from here, the engine's (MT-18): the ways about the town the scene's offer
// holds, and the roads, the places further off and a site's way out, which the runner and the page had each made for
// themselves from the screen (the parity measure: 31 journeys the two had drawn apart). Which of them are on the map
// rather than in the rest is said here too (map), by JourneyFold, which the runner alone had read.
export class DoableJourneys {
  static readonly open = 'Open the world map';
  // The journeys the scene's offer leaves out, by command, words and time: none to where a way from here already goes
  // (CL-07: the same place offered twice, as a way and as a journey); inside a site, the way out as the compass gives
  // it (Compass.out), the whole route in one act (cold play 4, CL-44).
  static more(flat: readonly Row[], screen: Screen, out?: Route): Journey[] {
    const had = new Set<string>();
    for (const row of flat) {
      if (!row.does) { continue; }
      had.add(row.does);
      const journey = this.reached(row);
      if (journey) { had.add(journey); }
    }
    const leaving = out?.command && !out.barred && !had.has(out.command)
      ? [{ command: out.command, label: `Out to ${Typography.plain(out.name)}`, minutes: out.minutes, leaves: true as const }]
      : [];
    return [...leaving, ...JourneyFold.every(screen).filter(d => !had.has(`travel:${d.id}`))
      .map(d => ({ command: `travel:${d.id}`, label: `Set out for ${d.name}`, minutes: d.minutes }))];
  }
  // The rows with those journeys not kept in the rest marked as on the map. In a country drawn in hexes a journey
  // across it is the map's: of those the fold keeps, only the walks about the town the company is in and the way out
  // stay in the rest (the owner, 31 October: "move all cross-hex travel out of the play environment"; the page's own
  // rule till MT-18, MenuModel.stays, which the parity measure found the runner and serve did not keep). An aim's
  // journey across the country is the map's too, the map opening on it (MapView.aim), where the engine had kept it in
  // the rest and the page had not drawn it (the parity measure's page engine only, MT-18).
  // One the four lead with that goes across the country opens the map at where it goes (chart), every client alike:
  // the page charts it, the runner opens its journeys there; the journey itself is set out on from the map (the lead's
  // ruling, 20 November, on the parity measure's page pressed: the page had opened the map, the runner set out).
  // While the world map is hidden (compactification, the owner, 26 November: "The world map can be hidden for now";
  // OR-1242), no row opens it and nothing leads to it: a way across the hex is the map's alone (Crossing), so the gold
  // that would have led there leads nowhere rather than to an act that would be refused, and the aim says in its own
  // words where it is.
  static mapped(rows: Row[], screen: Screen, out?: Route): Row[] {
    const all = this.charting(rows, screen, out);
    return Surfaces.has(screen, 'the_map') ? all : all.filter(r => r.id !== 'view:map' && !r.chart && !r.map);
  }
  private static charting(rows: Row[], screen: Screen, out?: Route): Row[] {
    const fold = JourneyFold.kept(screen, out), drawn = !!screen.region?.land?.tracts;
    // Not a walk whose way leaves the hex (Destination.crosses): that is the map's, as any crossing is.
    const about = new Set([...(screen.around ?? []).filter(d => !d.crosses).map(d => d.id),
      ...out?.command ? [out.command] : [], ...out?.to ? [out.to] : []]);
    const kept = drawn ? new Set([...fold].filter(id => about.has(id))) : fold;
    // A way walked into another hex (onto the road out, into the wood's heart) is the map's too, as the page has it
    // (MenuModel.stays, Passages.crosses): offered by its command, it had stood in the rest (the parity measure).
    const crossing = new Set(drawn ? screen.exits.filter(e => e.crosses).map(e => e.destination.id) : []);
    const marked = rows.map(r => r.led ? (drawn ? this.charted(r, about, screen) : r) : this.mark(r, kept, crossing));
    const going = new Set(marked.flatMap(r => r.does ? [r.does] : []));
    // The journey a charted row opens the map on, there to be set out on, where no row of the rest does it: in the
    // journey's own words, which the map says.
    const set = marked.flatMap((r, i) => r.chart && !going.has(`travel:${r.chart}`)
      ? [{ id: `travel:${r.chart}`, label: rows[i]!.called ?? rows[i]!.label, does: `travel:${r.chart}`,
        witnesses: r.witnesses, map: true as const, ...rows[i]!.minutes ? { minutes: rows[i]!.minutes } : {} }] : []);
    // And the map itself, where any journey is set out on from it, but underground (MenuModel.country, the page's
    // own row till now: the parity measure's page only, MT-18), the runner's journeys and serve's map alike.
    // Where the map sets out from here, it is offered whatever is yet laid (Screen.overland): the scene lays only the
    // aim's journey, the rest the map's as it opens (routes on demand). Its row says no number of journeys: a count on
    // the map's row was a notification (the owner, 25 November: "Why is the map sending you a notification?").
    const all: Row[] = [...marked, ...set], map = drawn && !Floors.planned(screen)
      && (!!screen.overland || all.some(r => r.map || r.chart));
    // One row opens the map, never two (the owner's playtest, 25 November: the landing offered "Open the map" and
    // "Open the world map" at once): the row led with across the country where it is the aim's, in its gold; else the
    // map's own.
    const gilt = all.filter(r => r.chart && r.witnesses.some(w => w.aspects.includes('undertaking')));
    if (gilt.length) { return [...all.filter(r => !r.chart || gilt.includes(r)), { id: 'view:map', label: 'Open the world map', does: 'view:map', witnesses: [] }]; }
    const plain = all.filter(r => !r.chart);
    return map || plain.length < all.length
      ? [...plain, { id: 'view:map', label: 'Open the world map', does: 'view:map', witnesses: [] }] : all;
  }
  // A row the four lead with across the country, as opening the map at where it goes: by the map's own id where its
  // own is the journey's (map:<place>), so that the journey keeps its id, set out on from the map.
  // Only one that leaves the hex the company is in: going into the town from the stretch of country it stands in, or
  // to a place within it, is entered, not charted (a1's Millholm from its own hex, 89: the led "To the corn-store"
  // had opened the map, and the company stayed out: test/safe-zone-browser at 390 wide).
  private static charted(r: Row, about: Set<string>, screen: Screen): Row {
    const to = /^travel:(.+)$/.exec(r.does ?? '')?.[1];
    // A way out of here says itself whether it crosses (ExitRow.crosses); a journey further, by where it goes.
    const exit = screen.exits.find(e => e.id === r.id);
    const crosses = exit ? !!exit.crosses : !!to && this.crosses(screen, to);
    // A walk about the town, or the way out of a site, is walked; a way whose own exit crosses is the map's all the
    // same (the way out of the ruin at region__w5 is the road over in the next hex: 28 December).
    if (!to || !crosses || (!exit && (about.has(to) || about.has(r.does!)))) { return r; }
    // Said as what it does: the way leaves the hex, so the step is opening the map, gold as the aim's step is (the
    // owner, 25 November: ways to another hex appear only on the map; one act had carried a company from a town
    // across several hexes without the map opened).
    // Opening the map takes no time: the journey's minutes are its own row's, set out on from the map.
    const opening = { ...r };
    delete opening.minutes;
    return { ...opening, id: this.id(r.id), does: `view:map:${to}`, chart: to, label: DoableJourneys.open,
      called: DoableJourneys.open };
  }
  // Whether a journey is one no row can offer while the world map is hidden (compactification; earned by the fourth
  // level, Earned): one across a country drawn in hexes, which is the map's alone (the owner, 25 November). The aim's
  // step that is such a journey is said, not gold (AimContinuity: OR-7112): gold on a row no client draws is dead gold.
  static unmapped(screen: Screen, command?: string): boolean {
    return !Surfaces.has(screen, 'the_map') && this.leaves(screen, command);
  }
  // Whether a journey leaves the hex, the map carried or not (in a country drawn in hexes).
  private static leaves(screen: Screen, command?: string): boolean {
    const to = /^travel:(.+)$/.exec(command ?? '')?.[1];
    return !!to && !!screen.region?.land?.tracts && this.crosses(screen, to);
  }
  // Whether a row of the glance is one no client draws while no map is carried: a journey across the hex (unmapped),
  // or a way walked into another hex (an exit that crosses, which mark() makes the map's). Such a row is never among
  // the four, the ways or the lenses, and never what a walker takes (the owner, 2 December: "openings stay in the
  // hex"; one projection): its gold had been dead, and the walkers had walked it where a player could not (OR-7280).
  static undrawn(screen: Screen, row: { command?: string; exit?: string }): boolean {
    return !Surfaces.has(screen, 'the_map') && this.beyond(screen, row);
  }
  // Whether a row of the glance goes beyond the hex, the map carried or not: a journey across it, or a way walked into
  // another hex. Once the map is carried such a row is still the map's alone, never a lead of the scene's, but where it
  // is the aim's step, which leads in gold to the map (the owner, 25 November; OR-9840: the town's glance on talirawe
  // had led the road out, the edge of the country and Icelake hexes off once a map was carried).
  static beyond(screen: Screen, row: { command?: string; exit?: string }): boolean {
    if (!screen.region?.land?.tracts) { return false; }
    if (this.leaves(screen, row.command)) { return true; }
    const exit = row.exit ? screen.exits.find(e => e.id === row.exit) : undefined;
    return !!exit?.crosses
      || (!!row.command && screen.exits.some(e => e.crosses && e.acts.some(a => a.command === row.command)));
  }
  // The rows the scene may lead with: none beyond the hex (see beyond) but the aim's own way, a candidate for its
  // reasons (the aim's step, its journey, what it names, the way toward it), a lead once it is gold (continues).
  static within<T extends { command?: string; exit?: string; whys?: readonly string[]; continues?: true }>(
    screen: Screen, rows: T[], gold = false): T[] {
    const kept = rows.filter(r => this.aims(r, gold) || !this.beyond(screen, r));
    // The leads (gold): where all of them go beyond, they are the map's lead, kept (see Glance.of).
    return gold && !kept.length ? rows : kept;
  }
  private static aims(r: { whys?: readonly string[]; continues?: true }, gold: boolean): boolean {
    return !!r.continues || (!gold && !!r.whys?.some(w => DoableJourneys.aim.has(w)));
  }
  private static readonly aim: ReadonlySet<string> = new Set(['advance', 'bound', 'named', 'toward']);
  // The rows a client draws (none undrawn).
  static drawn<T extends { command?: string; exit?: string }>(screen: Screen, rows: T[]): T[] {
    return rows.some(r => this.undrawn(screen, r)) ? rows.filter(r => !this.undrawn(screen, r)) : rows;
  }
  // Whether a journey leaves the hex the company is in: not one into a town a way from here walks into without
  // crossing (Millholm's corn-store from Millholm's own stretch of country, by its gate), nor to a place of the
  // country's own hex; every other journey across a country drawn in hexes does. By the journey's own word first,
  // where the screen lays it with its stops (Destination.crosses, by the hexes they lie in): the lead asked it and the
  // row drawn did not, so that the aim's own journey through the wood, led in gold, was drawn nowhere (OR-11153).
  private static crosses(screen: Screen, to: string): boolean {
    const laid = JourneyFold.every(screen).find(d => d.id === to);
    if (laid?.crosses || laid?.stops?.length) { return !!laid.crosses; }
    const land = screen.region?.land, towns = Object.keys(land?.towns ?? {}), at = this.town(towns, to);
    if (at && screen.exits.some(e => !e.crosses && this.town(towns, e.destination.id) === at)) { return false; }
    return !LandCrossing.at(screen, to);
  }
  private static town(towns: string[], id: string): string | undefined {
    return towns.find(t => id === t || id.startsWith(`${t}_`));
  }
  // The id a row led with across the country is drawn by: map:<place> for its journey's own.
  static id(choice: string): string { return choice.replace(/^travel:/, 'map:'); }
  // A step into the next hex is the map's, and set out on as every journey of the map's is (Travel.go): done by the
  // way's own command it is refused (Crossing), so that every such row of the map did nothing (OR-12700).
  private static mark(r: Row, kept: Set<string>, crossing: Set<string>): Row {
    const to = r.to, goes = this.reached(r);
    return r.opens ? { ...r, opens: r.opens.map(k => this.mark(k, kept, crossing)) }
      : to && crossing.has(to) ? { ...r, map: true, ...goes ? { does: goes } : {} }
        : r.does?.startsWith('travel:') && !JourneyFold.keeps(kept, r.does) ? { ...r, map: true } : r;
  }
  // Only an ordinary step can stand in for a journey. A hazardous crossing may bind the same destination.
  static step(act: { does?: string; to?: string; binds?: Record<string, string> }): string | undefined {
    return act.does === 'go' ? act.to ?? act.binds?.destination : undefined;
  }
  static reached(row: Pick<Row, 'step' | 'to'>): string | undefined {
    return row.step && row.to ? `travel:${row.to}` : undefined;
  }
}
