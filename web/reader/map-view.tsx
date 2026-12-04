import { JourneyCourse } from './journey-course';
import { Guidance } from './guidance';
import { Aims } from './aims';
import { Followed } from './followed';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import type { Knowing, RegionChart, Screen } from '../../src/presentation/screen-types';
import type { Choice } from '../../src/presentation/choice-list';
import type { ReaderApp } from './reader-app';
import { HexLand } from './hex-land';
import { BoardField } from './board-field';
import type { Courses, Dress } from './board/board-types';
import { PlaceFacets } from '../../src/presentation/place-facets';
import { Fold } from '../../src/presentation/fold';
import { MenuModel } from '../../src/frame/menu-model';
import { Notices } from './notices';
import { Typography } from '../../src/presentation/typography';
import { FictionalTime } from '../../src/campaign/fictional-time';
import { Marks } from '../../src/presentation/marks';
import { Words } from '../../src/presentation/words';
import { RouteCard } from './route-card';
import { MapRows, type MapRow } from '../../src/presentation/map-rows';
import type { Glance } from '../../src/presentation/glance-types';

// The map (Mission 18, the owner's correction): the whole screen, the country as an illustrated hex crawl, with as
// little else over it as will do. Every hex the company knows is drawn as its land, the ring just beyond as country
// glimpsed, the rest dark; rivers and roads run across it as the land's own; each place known stands on it with its
// sign, towns named large; you in gold, where you are bound ringed in gold. Over it, quietly: where you are, at the
// top; nearer, further and back to you, at the top right with the close; a hex or place chosen, at the foot, with how
// to go there. Dragged to move about it; its wheel or its buttons bring it nearer. A hex you know is somewhere to go,
// next door or across the country you can see. Open, it has the keys, and what would be said over the page is said
// over it; what is chosen is let go of by Esc, before it closes the map, or by the Plan's own quiet cross.
export class MapView {
  static View({ app, screen }: { app: ReaderApp; screen: Screen }) {
    // Opened with an aim whose way is known, the map has it chosen and its set-out to hand (gone out of a town toward
    // the aim, the next thing to do is go: the owner, 31 October).
    const [aim] = useState(() => MapView.aim(app, screen));
    const [chosen, choose] = useState<string | undefined>(aim), [keyed, key] = useState(aim ? 1 : 0), region = screen.region;
    const [pointed, point] = useState<string>(), [planned, plan] = useState<Record<string, string[] | null>>({});
    useEffect(() => { MapView.ask(app, screen, { chosen, planned, plan }); }, [app, screen, chosen, planned]);
    const dialog = useRef<HTMLElement>(null), bound = region && BoardField.whither(region, app.state.frame?.bound?.id);
    // A place chosen by the keys: the way there is the next thing they reach, not the rest of the places on the map.
    // Touched, a hex or a place is chosen (a presentation gesture), and its way, how long and when the company would
    // come there are shown; setting out is the card's own act, committed as every act is, never by touching again (the
    // owner, 15 November: no double-selection that travels; a touch had set out at once, OWN-48, and then on the second).
    const pick = useCallback((id: string, keys?: boolean) => {
      choose(id);
      if (keys) { key(n => n + 1); }
    }, []);
    const forget = useCallback(() => { MapView.forget(dialog.current, choose); }, []);
    useEffect(() => {
      const before = MapView.hold(dialog.current);
      return () => { MapView.release(before); };
    }, []);
    useEffect(() => { if (keyed) { MapView.onward(dialog.current); } }, [keyed]);
    const map = (
      <section className="field-map" data-region="map" aria-label="The map" role="dialog" aria-modal="true"
        tabIndex={-1} ref={dialog} onKeyDown={e => MapView.escape(e, app, chosen ? forget : undefined)}>
        {region?.land ? <BoardField.View region={region} chosen={MapView.shown(region, chosen)} choose={pick} bound={bound}
          face={screen.party[0]?.face?.medium} walking={app.state.walking?.way} learned={app.state.walking?.known} walked={app.state.walking?.done}
          point={point} courses={MapView.courses(app, screen, { chosen, bound, planned })} dress={MapView.dress(app, screen)} />
          : <p className="none">You have no map of this country yet.</p>}
        <header className="field-head"><p className="where"><span className="title">{app.state.frame!.title}</span>
          <span>The map</span></p><h1 className="place">{Typography.curl(Words.upper(screen.place.name))}</h1></header>
        <MapView.Plan app={app} screen={screen} chosen={chosen} clear={forget} pointed={pointed} view={choose} />
        <button type="button" className="field-shut" data-action="close" aria-label="Back to where you are" onClick={app.back}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        <Notices.View app={app} map />
      </section>
    );
    return typeof document === 'undefined' ? map : createPortal(map, document.body);
  }
  // The ways laid on the map: each the itinerary its set-out would go by (see way), as the journey goes it, never the
  // board's own shortest way where there is one. A hex or a mark chosen had been looked up as itself, found no plan, and
  // had the board's way laid, while the journey went by the itinerary's ways (the owner, 11 November: "the route
  // preview and executed travel still disagree").
  // A hex chosen, which no itinerary of the screen's is for, is laid by the engine's own plan once it is had, and
  // nothing until then (see ask); so is a journey held to one.
  static courses(app: ReaderApp, screen: Screen, at: { chosen?: string; bound?: string;
    planned: Record<string, string[] | null> }): Courses {
    const along = (id?: string) => id === undefined ? undefined : JourneyCourse.planned(screen, id)
      ?? JourneyCourse.along(screen, at.planned[MapView.asked(screen, id)] ?? undefined) ?? [];
    const g = app.state.frame?.leaf?.glance;
    return { chosen: at.chosen === undefined ? undefined : along(MapView.whither(screen, at.chosen, g)),
      bound: along(app.state.frame?.bound?.id),
      aimed: !!at.bound && Guidance.shown(app) && at.bound === MapView.aimed(app, screen) };
  }
  // What each place is to the company, as the map's marks draw it (see PlaceFacets): its one colour, the aim's gold only
  // where the page shows the way (see Guidance), and a companion's icon.
  static dress(app: ReaderApp, screen: Screen): Dress {
    const facets = PlaceFacets.of(screen, app.state.frame?.leaf.glance), gilded = Guidance.shown(app);
    return Object.fromEntries([...facets].map(([id, leaves]) => {
      const mark = Fold.mark(leaves, gilded);
      return [id, { ...mark?.tone ? { tone: mark.tone } : {}, ...mark?.companion ? { companion: true } : {} }];
    }).filter(([, d]) => Object.keys(d as object).length));
  }
  // Where a choice on the map would set out for: the itinerary's place, else the journey its set-out makes.
  private static whither(screen: Screen, chosen: string, glance?: Glance): string | undefined {
    if (!screen.region?.land) { return undefined; }
    const way = MapView.way(screen, chosen, glance);
    return way.d?.id ?? MapRows.place(way.go?.command);
  }
  // The engine's plan for where the map would set out for that the screen has none of, asked once for each.
  static ask(app: ReaderApp, screen: Screen, at: { chosen?: string; planned: Record<string, string[] | null>;
    plan: (f: (p: Record<string, string[] | null>) => Record<string, string[] | null>) => void }): void {
    const g = app.state.frame?.leaf?.glance;
    for (const id of [at.chosen && MapView.whither(screen, at.chosen, g), app.state.frame?.bound?.id]) {
      const key = id && MapView.asked(screen, id);
      if (!id || !key || key in at.planned || JourneyCourse.planned(screen, id)) { continue; }
      at.plan(p => ({ ...p, [key]: null }));
      void app.engine.request<string[] | null>({ kind: 'plan', destination: id })
        .then(stops => { at.plan(p => ({ ...p, [key]: stops })); }).catch(() => undefined);
    }
  }
  // A plan is from where the company stands when it is asked.
  private static asked(screen: Screen, id: string): string { return `${screen.place.id}>${id}`; }
  // The place the aim shown is set out for, where the way to it is known and the map has it.
  // The aim followed, when the map cannot show where it is and it names someone who might know.
  static unplaced(app: ReaderApp, screen: Screen): { aim: string; who: string } | undefined {
    const aim = Followed.of(screen), who = screen.aims?.find(a => a.followed)?.who ?? [];
    return aim && who.length && !MapView.aim(app, screen) ? { aim, who: MapView.who(screen) } : undefined;
  }
  static aimed(app: ReaderApp, screen: Screen): string | undefined { return MapView.aim(app, screen); }
  private static aim(app: ReaderApp, screen: Screen): string | undefined {
    // The aim followed, where it names somewhere the company knows the way to; else where the page leads toward it.
    // Another aim held is not the map's to open on (the owner's play of 7 November: "your aim" is the one followed).
    const followed = Followed.of(screen), g = app.state.frame?.leaf?.glance;
    const named = followed && Aims.named(screen, screen.destinations ?? [], followed)?.id;
    if (named && screen.region?.land && MapView.way(screen, named, g).go) { return named; }
    // The aim's journey, or the way out into the country it leads by (the road the father went out by).
    const following = app.state.frame?.leaf.glance?.following ?? [];
    const id = following.find(a => a.startsWith('travel:'))?.slice('travel:'.length)
      ?? screen.exits.find(e => following.includes(e.id) && e.transition === 'travel')?.destination.id;
    if (id && screen.region?.land && MapView.way(screen, id, g).go) { return id; }
    // Where the aim is, on the map, though no way there is known yet: chosen, its card says so.
    const land = screen.region?.land, marked = new Set([...land?.marks.map(m => m.id) ?? [],
      ...(screen.region?.areas ?? []).filter(a => a.kind === 'settlement').map(a => a.id)]);
    // The way out it leads by, marked on the map (the road the father went out by), chosen though it is a step away.
    if (id && marked.has(id)) { return id; }
    return land ? Aims.named(screen, [...marked].map(m => ({ id: m })), followed)?.id : undefined;
  }
  // Opened, the map takes the keys' focus and holds it: what is under it is out of reach (and unread) until it
  // closes, when the focus goes back to what had it, or, where that has gone, to the first thing to do.
  private static hold(dialog: HTMLElement | null): Element | null {
    const before = document.activeElement, under = document.querySelector<HTMLElement>('.frame');
    if (under) { under.inert = true; }
    dialog?.focus({ preventScroll: true });
    return before;
  }
  // Closed, the focus back on what had it; where that has gone, or was only the page itself (opened by its key from a
  // place, what had the focus went with the place's page), on the first thing to do there, or else on the map's tab.
  private static release(before: Element | null): void {
    const under = document.querySelector<HTMLElement>('.frame');
    if (under) { under.inert = false; }
    const back = before instanceof HTMLElement && before.isConnected && before !== document.body ? before
      : document.querySelector<HTMLElement>('[data-action="choice"]')
        ?? document.querySelector<HTMLElement>('[data-action="mode"][data-view="map"]');
    back?.focus({ preventScroll: true });
  }
  // What is chosen let go of, the keys kept on the map (what had them may have gone with it).
  private static forget(dialog: HTMLElement | null, choose: (id?: string) => void): void {
    choose(undefined); dialog?.focus({ preventScroll: true });
  }
  // Esc over the map lets go of what is chosen, if anything is and the keys are not being shown (those are put away
  // first, as anywhere); otherwise it goes on to the page, which closes the map.
  private static escape(e: KeyboardEvent, app: ReaderApp, forget?: () => void): void {
    if (e.key !== 'Escape' || !forget || app.state.help) { return; }
    e.stopPropagation(); forget();
  }
  // When the company would come there, set out now, and whether after dark: the time a journey takes had been said,
  // and not what it would cost of the day (the cold review's "expedition ledger").
  static arrival(screen: Screen, minutes: number): string {
    const [day, time] = FictionalTime.at(screen.elapsed, minutes).split(', '), today = FictionalTime.at(screen.elapsed).split(', ')[0];
    const dark = Marks.journey(screen.elapsed, minutes) ? ', after dark' : '';
    const said = `${time}${day === today ? '' : ` on ${day!.toLowerCase()}`}${dark}`;
    return [`You would come there about ${said.replace(/\.$/, '')}.`, MapView.provision(screen, minutes)]
      .filter(Boolean).join(' ');
  }
  // What the way would cost of the company's food and rest, as the rules have it: a ration at each mealtime it
  // passes (a day apart), and going on weary (the owner's play of 10 November: travel said nothing of either).
  static provision(screen: Screen, minutes: number): string {
    const e = screen.expedition, arrive = screen.elapsed + minutes / FictionalTime.minutesPerTick;
    const meals = e.mealAt === undefined || arrive < e.mealAt ? 0 : 1 + Math.floor((arrive - e.mealAt) / MapView.day);
    const eat = !meals ? '' : e.rations >= meals
      ? `You would eat ${meals === 1 ? 'a ration' : `${meals} rations`} on the way, of the ${e.rations} you carry.`
      : `You would need ${meals === 1 ? 'a ration' : `${meals} rations`} on the way, and carry ${e.rations || 'none'}: you would go hungry.`;
    return [eat, e.weary ? 'You are weary, and would go on without sleep.' : ''].filter(Boolean).join(' ');
  }
  static readonly day = 144;
  // Whether a place chosen is only heard of, its country not yet seen.
  private static heard(screen: Screen, chosen: string): boolean {
    return screen.region?.land?.marks.some(m => m.id === chosen && m.state === 'heard') ?? false;
  }
  // Where an aim not on the map might be learnt: from whom it names, or else that it is not on the map yet.
  static who(screen: Screen): string {
    const who = screen.aims?.find(a => a.followed)?.who ?? [];
    return who.length ? `Not yet on your map: ${Words.listed(who)} may know where.` : 'Not yet on your map.';
  }
  // The way to a place chosen by the keys, next for them: how to set out, or, where there is no way, what it is.
  private static onward(dialog: HTMLElement | null): void {
    (dialog?.querySelector<HTMLElement>('.plan .go') ?? dialog?.querySelector<HTMLElement>('.plan .to'))?.focus();
  }
  // What a hex or a place chosen is, and how to go there: by the way the page plans, leg by leg; or across country.
  // Chosen, it can be let go of again by a touch as well as by Esc. Nothing chosen, what the pointer is over is told
  // the same way, and that a touch sets out for it (the owner, OWN-47).
  static Plan({ app, screen, chosen: picked, clear, pointed, view }: { app: ReaderApp; screen: Screen; chosen?: string;
    clear?: () => void; pointed?: string; view?: (id: string) => void }) {
    const region = screen.region, land = region?.land, chosen = picked ?? pointed, over = !picked;
    if (!chosen || !region || !land) {
      // The aim followed, when the map cannot show where it is: said so, not left out (the product-design review's
      // PD-12: following the crown, the map stayed on the town and said nothing of it).
      const aim = Followed.of(screen) && !MapView.aim(app, screen) ? Followed.of(screen) : undefined;
      return aim ? <aside className="plan" aria-label="A place on the map" aria-live="polite">
        <p className="label">Your aim</p><p className="aim-unplaced">{Typography.curl(aim)}</p>
        <p className="how">{Typography.curl(MapView.who(screen))}</p></aside> : null;
    }
    return <RouteCard.View app={app} screen={screen} chosen={chosen} {...clear ? { clear } : {}} over={over}
      {...view ? { view } : {}} />;
  }
  // A hex or a place chosen: what it is called, the way the page plans there, whether you are there already, and how
  // to set out for it, if there is any way to.
  // Where the engine sets out for the place chosen from the map (MapRows: its journey, or its way into the next
  // stretch), the card plays that row and no plan of its own: the card had planned from the screen's own lists, which
  // do not hold every place the map's rows set out for, and set out for the hex such a place stands in (leaving
  // Porthalen for the way into Tolleth, the card's Travel to went to the open fields east of Reedbridge:
  // test/page-walk-browser, OR-840). The page's plans are only for what the engine's rows do not reach (a hex itself,
  // across the country).
  static way(screen: Screen, chosen: string, glance?: Glance) {
    const region = screen.region!, land = region.land!;
    const cell = /^hex:(\d+)$/.exec(chosen)?.[1], id = cell !== undefined ? MapView.on(land, Number(cell)) : chosen;
    const area = region.within[id] ?? id, row = glance && MapView.row(glance, screen, id);
    const name = cell !== undefined ? MapView.ground(land, Number(cell), region)
      : region.areas.find(a => a.id === chosen)?.name ?? land.marks.find(m => m.id === chosen)?.name ?? row?.name ?? chosen;
    // The place itself before what it lies in: a keep in a fen is set out for, not the fen.
    const plans = [...screen.destinations ?? [], ...screen.roads ?? [], ...screen.around ?? [], ...screen.mapped ?? []];
    const d = plans.find(x => x.id === id) ?? plans.find(x => x.id === area);
    const mark = land.marks.find(m => m.id === chosen), within = region.areas.find(a => a.here)?.id === area;
    // A place the company is inside is where it is, never set out for (round 8, N).
    const inside = screen.path.some(p => p.id === id);
    const here = inside || (cell !== undefined ? land.here === Number(cell) || (!land.tracts && within) : mark ? mark.here : within);
    // A place the page plans no way to is not set out for (a journey that knows no way leaves nothing to go on with),
    // unless its hex is country the company can see: then across it, to the place's hex (a barrow heard of, beside
    // the wood the company stands in, had been "no way there yet": Mission 19's play).
    // Across the country to a place shown, only as the engine allows (see LandCrossing): never to one in the company's
    // own hex, which went out of the town into the country about it, to a circus ground or an orchard behind the
    // houses (the owner's player report, 12 November).
    const across = mark && land.across?.[mark.id];
    const go: Choice | undefined = inside ? undefined : row ? MapView.leaving(screen, MapView.played(row), here)
      : d ? MapView.leaving(screen, MenuModel.journey(d), here) : here ? undefined : MapView.step(screen, id, cell)
      ?? (mark ? across ? { id: across, label: `Go across country to ${name}`, tone: 'way', command: across } : undefined
        : MapView.across(land, cell, name) ?? (cell !== undefined ? MapView.toward(land, Number(cell), name) : undefined));
    return { cell, name, d, here, go, ...row ? { minutes: row.minutes } : {} };
  }
  // The engine's row of the map's for a place (see MapRows), but the way into a place on the company's own stretch,
  // which the card's Enter has (MapMenu's enter) and is no journey.
  private static row(glance: Glance, screen: Screen, id: string): MapRow | undefined {
    let rows = MapView.rows.get(glance);
    if (rows?.screen !== screen) { rows = { screen, rows: MapRows.of(glance, screen) }; MapView.rows.set(glance, rows); }
    return rows.rows.find(r => r.place === id && !r.close);
  }
  private static readonly rows = new WeakMap<Glance, { screen: Screen; rows: MapRow[] }>();
  // The engine's row as the card's set-out: its own id, words and act.
  private static played(r: MapRow): Choice {
    return { id: r.row.id, label: r.row.label, tone: 'way', command: r.row.does!,
      ...r.row.shut ? { disabled: r.row.shut } : {} };
  }
  // What is chosen as the board shows it: a place viewed from the map's menu is chosen as itself, so that its card plays
  // the engine's row for it (see way), and the board rings its mark, its town or its hex (BoardField.whither).
  static shown(region: RegionChart, chosen?: string): string | undefined {
    return chosen && (BoardField.whither(region, chosen) ?? chosen);
  }
  // Set out from inside a town or a site, the map says the company leaves where it is: consulted from a room of a
  // town, the map had set out from it as if from the open road (the owner's play of 10 November).
  // Set out for the ground a site stands on, from within it, is leaving it: underground in Lapisrecs, its own hex had
  // been "Journey to Lapisrecs" (round 8, N).
  static leaving(screen: Screen, go: Choice, here = false): Choice {
    const inside = screen.place.kind === 'room' && screen.path.some(p => ['settlement', 'site'].includes(p.kind));
    const site = here ? screen.path.findLast(p => p.kind === 'site') : undefined;
    if (site) { return { ...go, label: `Leave ${site.name}` }; }
    return inside ? { ...go, label: `Leave ${screen.place.name} and ${go.label.charAt(0).toLowerCase()}${go.label.slice(1)}` }
      : go;
  }
  // A way from where the company stands into the hex chosen, or to the place chosen, which the page leaves to the
  // map (see Passages.crosses): every such way is the map's to take, so none is lost with the page's (the owner, 9
  // November: cross-hex movement on the world map alone; Sarn's fern plains had no plan the map could set out on).
  private static step(screen: Screen, id: string, cell?: string): Choice | undefined {
    const e = screen.exits.find(x => x.crosses && !x.blocked
      && (x.destination.id === id || (cell !== undefined && x.cell === Number(cell))));
    // Set out on as any journey is, leg by leg (Travel.go), the one way the campaign carries a company over into the
    // next hex: the way's own command had been handed to the map and crossed with no journey (the travel-contract
    // review, 9 November).
    return e ? { id: `travel:${e.destination.id}`, label: `Go to ${e.destination.name.replace(/^The /, 'the ')}`,
      tone: 'way', command: `travel:${e.destination.id}` } : undefined;
  }
  // Where no way is known, across the open country to the hex: a hex chosen, the hex a place seen stands on, or one
  // with something on it not yet made out, at the edge of what is known (going to look is how it is found out); never
  // into the sea or a lake, where there is no stretch of country to come to (the navigation review).
  private static across(land: NonNullable<RegionChart['land']>, cell: string | number | undefined,
    name: string): Choice | undefined {
    const n = Number(cell), near = land.marks.some(m => m.cell === n && m.state === 'unknown');
    if (!land.tracts || cell === undefined || !(land.known.includes(n) || near) || !MapView.walkable(land, n)) {
      return undefined;
    }
    const id = land.goes?.[n];
    if (!id) { return undefined; }
    return { id: `travel:${id}`, label: `Go across country to ${name}`, tone: 'way', command: `travel:${id}` };
  }
  // A hex not yet made out may still be chosen (the owner, 15 November: a cell to travel to even if never been there, and
  // what is known of it said): the company strikes out toward it, to the known ground nearest it that is nearer than
  // where it stands, and the country beyond is drawn as it comes to it.
  private static toward(land: NonNullable<RegionChart['land']>, cell: number, name: string): Choice | undefined {
    if (!land.tracts || !MapView.walkable(land, cell)) { return undefined; }
    const W = land.width, at = (n: number) => [n % W + (Math.floor(n / W) % 2 ? .5 : 0), Math.floor(n / W) * .866] as const;
    const dist = (a: number, b: number) => Math.hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1]);
    const best = land.known.filter(n => land.goes?.[n] && MapView.walkable(land, n) && n !== land.here)
      .sort((a, b) => dist(a, cell) - dist(b, cell))[0];
    const here = land.here ?? best;
    if (best === undefined || here === undefined || dist(best, cell) >= dist(here, cell)) { return undefined; }
    return { id: `travel:${land.goes![best]}`, label: `Strike out toward ${name}`, tone: 'way', command: `travel:${land.goes![best]}` };
  }
  // What a hex chosen is gone to as: the stretch of open country on it; on an authored country's land, which has no
  // stretches, the place whose block of the land it lies in, or, between the places its author set (the margin of
  // the map, a square of the author's grid with nothing in it), the place nearest it (over the march into Merrowdale
  // every hex had said "You know no way there yet": the owner, OWN-43). A place on the map is set out for itself, by
  // the way the page plans (Itineraries.mapped), never for the hex it stands on: the map had stopped beside it, and
  // from beside a march-stone the country beyond was never drawn (the navigation review).
  static on(land: NonNullable<RegionChart['land']>, cell: number): string {
    return land.goes?.[cell] ?? `hex:${cell}`;
  }
  // Whether a hex is land to walk: the sea and the lakes have no stretch of country (see RegionTracts.cells).
  static walkable(land: NonNullable<RegionChart['land']>, cell: number): boolean {
    return !['sea', 'lake'].includes(HexLand.covers[land.cover[cell] ?? '.'] ?? '');
  }
  // How much the company knows of where is chosen (see Knowing): a place, as the land says; a hex, as the town or the
  // place on it, or, where nothing stands (no count is kept of open country), only that it is country it knows.
  private static told(region: RegionChart, chosen: string, here: boolean): string {
    const cell = /^hex:(\d+)$/.exec(chosen)?.[1], n = Number(cell), W = region.land?.width ?? 0;
    const on = cell === undefined ? chosen : region.land?.marks.find(m => m.cell === n)?.id
      ?? region.areas.find(a => a.kind === 'settlement' && a.y * W + a.x === n)?.id;
    if (here) { return 'You are here'; }
    if (!on) { return 'Country you know'; }
    return MapView.knowing[MapView.known(region, on) ?? 'seen'];
  }
  private static readonly knowing: Record<Knowing, string> = { visited: 'You have been here',
    seen: 'You have not been here', heard: 'You have only heard of it', unknown: 'Something you have not made out' };
  private static known(region: RegionChart, id: string): Knowing | undefined {
    const land = region.land, area = region.areas.find(a => a.id === id);
    if (!area || !land) { return land?.marks.find(m => m.id === id)?.state; }
    return area.kind === 'settlement' ? HexLand.town(land, area) : area.visited ? 'visited' : 'seen';
  }
  // A hex of open country, by its land, and where it lies: from the nearest town within a day or so, as the stretch
  // is named when you come to it ("wet ground east of Brightbridge": the bare "wet ground" said nothing of where, the
  // owner, OWN-47).
  static ground(land: NonNullable<RegionChart['land']>, cell: number, region?: RegionChart): string {
    const cover = HexLand.covers[land.cover[cell] ?? '.'] ?? 'meadow', W = land.width;
    const ground = ({ meadow: 'open fields', heath: 'open heath', wood: 'woodland', fen: 'wet ground',
      fell: 'the fellside', peak: 'the heights', sea: 'the sea', lake: 'water' } as Record<string, string>)[cover];
    const near = (region?.areas ?? []).filter(a => a.kind === 'settlement')
      .map(a => ({ a, by: MapView.apart(W, a.y * W + a.x, cell) })).sort((x, y) => x.by - y.by)[0];
    if (!near || near.by === 0 || near.by > 5) { return ground ?? 'open country'; }
    return `${ground ?? 'open country'} ${MapView.bearing(cell % W - near.a.x, Math.floor(cell / W) - near.a.y)} of ${near.a.name}`;
  }
  private static apart(width: number, a: number, b: number): number {
    return Math.hypot(a % width - b % width, Math.floor(a / width) - Math.floor(b / width));
  }
  private static bearing(dx: number, dy: number): string {
    const ways = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
    return ways[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]!;
  }
  static rise(p: { rise?: 'up' | 'down' }): string { return p.rise === 'down' ? '↓ ' : p.rise === 'up' ? '↑ ' : ''; }
  // A name in lines of about so many letters, broken between words.
  static wrap(text: string, width: number): string[] {
    const lines: string[] = [];
    for (const word of text.split(' ')) {
      const last = lines.at(-1);
      if (last !== undefined && last.length + word.length < width) { lines[lines.length - 1] = `${last} ${word}`; }
      else { lines.push(word); }
    }
    return lines;
  }
}
