import { PresentationResources, type SceneryTable } from '../ports/presentation-resources';
import type { Screen } from '../presentation/screen-types';
import { RegionIds } from '../region-ids';
import { SceneKinds, type Named, type SceneKind } from './scene-kinds';
import { Fits } from './fits';
import { Commissioned } from './commissioned';

// A painting of country of the kind the company has come into, for the page to open a chapter with: a settlement by
// its river or its frost, or a village's lane and fields; wild country by the land it is (a river's vale, a lake, a
// peak or a pass, a wood) or its region's terrain; a ruin, a tower or standing stones for a site; a fire or a moon at
// night. Each kind has a few, and a place is given the same one each time (by its id). Chosen by looking at the
// paintings (data/paintings/seen.json): wide country, with a way into it, never a figure who could be taken for
// someone met (a village fair's crowd under a church tower had opened a shrine's page and a road through a forest
// clearing: Mission 17's plays). A town in the woods is a clearing in them; one in the fens a mill on its bluff, or
// boats drawn up (a fen salt-house had opened on sheep in a wooded lane: play 13).
export class Scenery {
  // Which painting for which kind of place: the author's, in data/paintings/scenery.json.
  // Only the owner's commissioned paintings, never an old master (Commissioned: the owner, 25 November).
  static get views(): Record<string, string[]> { return this.read().views; }
  static get within(): Record<string, string[]> { return this.read().within; }
  // The land about, by its kind's own name.
  private static terrain(screen: Screen): string { return RegionIds.bare(screen.region?.terrain ?? ''); }
  // A country by its terrain alone, as it is seen before it is entered (the page that asks who comes to it).
  static country(terrain: string | undefined, key: string): string | undefined {
    const views = Commissioned.first(this.views[terrain ?? ''], this.views.wild);
    return views.length ? views[this.hash(key) % views.length] : undefined;
  }
  // The way into a town, as a new game's opening paints it (OWN-17): by the land its arrival is told in (the approach
  // lines of data/origins/tables.json, by terrain, the road out from under the trees where a terrain has none of its
  // own), never a sight the words deny (a frost town's way in, told by its snow-fences, turf roofs and peat, had opened
  // on boats drawn up in a pale bay: the opening's critique). The country the life was chosen over, where it is one of
  // these, so that the painting behind the choice sharpens into the way in.
  static get approaches(): Record<string, string[]> { return this.read().approaches; }
  static approach(screen: Screen, country?: string): string | undefined {
    const terrain = this.terrain(screen);
    const season = /; (\w+)$/.exec(screen.date?.long ?? '')?.[1];
    // Where the approaches of its land are only old masters, the land's own country (Commissioned); and where none of
    // a list fits the sky it opens under, the next (a marsh's one dusk bog in rain by day had opened on nothing, with
    // the country's own rain to hand: the painting misses of 27 November, OR-1760).
    const lists = [this.approaches[terrain] ?? this.approaches.forest, this.views[terrain], this.views.wild];
    for (const own of lists.filter(l => l?.length).map(l => [...l!])) {
      const all = season === 'winter' && !own.some(v => this.winter.has(v)) && this.winterOpen.length ? this.winterOpen
        : this.seasonal(own, season);
      // Never against the sky it opens under (BRIEF §3.4): a sunlit way in had been free to open a storm.
      const views = this.own(screen, all.filter(v => Fits.fits(screen, v)));
      if (!views.length) { continue; }
      return country && views.includes(country) ? country : views[this.hash(screen.place.id) % views.length];
    }
    return undefined;
  }
  // What is painted in winter is shown only in winter (a frozen river with skaters was shown on 23 Midsummer); and in
  // winter, where a kind has a winter painting, one of those (a cold country's town in summer is a grey northern bay,
  // in winter its frozen river: a fresh play had a leafy fair for a town of snow-fences and turf roofs).
  static get winter(): Set<string> { return this.read().winter; }
  // In winter, the way in through a country whose own paintings are all of leaf: a calm winter's open country instead
  // (M22's second review, OR-46: "snowy, Deepwinter" over a summer wood after an opening of sheep in leaf).
  static get winterOpen(): string[] { return this.read().winterOpen; }
  // An author's own painting for a place of theirs, kept before any kind's (data/paintings/scenery.json, places); or
  // several, the first that fits the place as it now is (Palla's waterfront in the sun of the dry, and in the rains).
  static get places(): Record<string, string | string[]> { return this.read().places; }
  // That painting, where it fits the place as it now is: the camp in the lee had been its campfire by night at noon,
  // and the Arcology's sunlit terraces stood in the rain (BRIEF §3.4); where it does not, the kind's choice, or none.
  // A stock opening's room is the opening's own, by its id within it (region__s1_adit_mouth is adit__mouth); and one
  // place's paintings of its seasons are one family, the season's shown (OR-447: the valley below the adit's mouth).
  // A province's place is its adventure's own, by its id within the installation (plongline__launch is
  // longline__launch): every painting an adventure was given had been shown where it is played alone, and in no
  // generated world (OR-11362).
  static authored(screen: Screen): string | undefined {
    const id = screen.place.id, own = this.places[id] ?? this.places[RegionIds.own(id)]
      ?? this.places[id.replace(/^region__s\d+_([a-z]+)_(\w+)$/, '$1__$2')];
    const season = /; (\w+)$/.exec(screen.date?.long ?? '')?.[1];
    // Of those that fit, one in the sky's own weather where there is one, as any kind's are (own).
    return this.own(screen, this.seasonal([own ?? []].flat(), season).filter(p => Fits.fits(screen, p)))[0];
  }
  // Under a roof (a room of a building, anywhere within a level of a site not said to be open, or a room whose kind
  // is seen from within: a shop off the market-place), no country is painted: the Hall cellar at Merrow had opened on
  // a sunlit wood (Mission 18's first walk), and a picture that contradicts the place is worse than none.
  static of(screen: Screen): string | undefined {
    const roofed = this.roofed(screen), season = /; (\w+)$/.exec(screen.date?.long ?? '')?.[1];
    const own = this.authored(screen);
    if (roofed && !own) { return undefined; }
    if (screen.dark) { return this.pick(this.seasonal(this.nights(screen), season), screen.place.id, screen); }
    if (own) { return own; }
    const where = this.where(screen), named = this.named(screen);
    const lands = named?.kind.lands, land = SceneKinds.ownId(screen.region?.terrain ?? '').find(w => lands?.[w]);
    const known = land ? lands![land] : named && SceneKinds.views(named, { roofed: false, underground: false });
    // A kind seen from within (a taproom, a cellar) is not painted as the country, nor is one with nothing to show.
    if (known && (!named!.kind.ground || !known.length)) { return undefined; }
    // A kind none of whose paintings fits the sky now (a sunlit market-place in rain, a garden at night) gives way to
    // what it lies in, painted for that sky (the town's own rain, its lit windows): never one against it, and never
    // none while one fits (the painting misses of a new life's first steps, 27 November, OR-1760).
    const kind = known && this.pick(this.seasonal(known, season), screen.place.id, screen);
    // One painted by its own country has nothing nearer to give way to, and is kept with the weather drawn over it.
    const kept = kind ?? (lands && (this.fair(this.seasonal(known!, season), screen)
      ?? this.fair(this.seasonal(known!), screen)));
    if (kept) { return kept; }
    // A site's ground, named by a name and no kind (Seolforfyrd), by the kind the map knows it for (a ruin): the
    // toll-house of dressed stone on the water had been a sunny glade with stags in it (Mission 20's first cold round).
    const mark = screen.region?.land?.marks.find(m => m.id === screen.place.id);
    const sited = mark && SceneKinds.kinds.find(k => k.kind === mark.kind)?.ground;
    // Where none of its own is painted in the sky now, its weather-free painting, never the land it stands in: in rain
    // Cloudtower, a watchtower on the fells whose one painting is in the sun, had been plain woodland, no tower drawn
    // (OR-8920; the owner's "there is _not_ a tower there", 19 December; AGENTS.md: a missing weather variant falls
    // back to the weather-free painting, never to a contradicting one). Its light still keeps (no sunlit tower by
    // night), and the page draws the weather over it where the outside is seen.
    const its = sited?.length ? this.seasonal(sited, season) : [];
    const site = this.pick(its, screen.place.id, screen) ?? this.fair(its, screen);
    // And where neither it nor its land is painted in the sky now, its own weather-free painting, then its land's: a
    // village's green in snow is a village, and never a town's back lane that happens to be painted grey (OR-13432).
    return site ?? this.land(screen, where, season) ?? this.fair(this.seasonal(known ?? [], season), screen)
      ?? this.land(screen, where, season, true);
  }
  // The dark over a place: a town's night, its windows lit; a village's; else its terrain's own, a wood's under the
  // moon; else the wild's moon over dark country.
  private static nights(screen: Screen): string[] {
    const where = this.where(screen), terrain = this.terrain(screen);
    const own = where !== 'settlement' ? `night:${terrain}` : this.village(screen) ? 'night:settlement:village' : '';
    return Commissioned.first(this.views[own], this.views[`night:${where}`], this.views.night);
  }
  private static village(screen: Screen): boolean { return screen.path.some(p => p.village); }
  // What a place is painted by where its kind is not: its land's form, its settlement's land, its terrain, its kind
  // of where; the first of these with a painting that fits the sky now, and after dark its where's night (a town's
  // lit windows, the wild's moon), which the hour's own rule keeps from the day.
  // A village is painted by a village's own, and by no town's. Where a season's own painting does not fit the hour (the
  // wood in snow by day, at night), the land's in no season does, before what is further from it; and then one in the
  // sky's own weather, out of its season (a village in the rain with two apple trees in flower, at midsummer, and not a
  // golden afternoon in a storm). fair: in any weather.
  private static land(screen: Screen, where: 'site' | 'settlement' | 'wild', season?: string,
    fair?: boolean): string | undefined {
    const area = screen.region?.areas.find(a => a.here);
    const form = area?.form?.replace(/^land_/, ''), terrain = this.terrain(screen);
    // A site whose own paintings were only old masters is painted by its land (Commissioned).
    const keys = where === 'site' ? ['site', terrain, 'wild'].filter((k): k is string => !!k)
      : [form && `${where}:${form}`, terrain && where === 'settlement' && `settlement:${terrain}`,
        where === 'wild' ? terrain : undefined, where === 'settlement' && this.village(screen)
          ? 'settlement:village' : where].filter((k): k is string => !!k);
    const lists = keys.map(k => this.views[k] ?? []);
    if (screen.expedition?.daylight && screen.expedition.daylight !== 'day') { lists.push(this.nights(screen)); }
    const tried = lists.flatMap(l => [this.seasonal(l, season), this.timeless(l), this.skied(l, screen, season)]);
    for (const list of tried) {
      const view = fair ? this.fair(list, screen) : this.pick(list, screen.place.id, screen);
      if (view) { return view; }
    }
    return undefined;
  }
  // The kind a place is painted by. One said to be under the open sky is no room: a kind seen only from within (a
  // counting-house, a cell) does not name it, whatever a word of its name or its id says, and it is painted by what it
  // lies in, its weather over it. An overturned cart out on a road had been a counting-house with a tall window, by the
  // "mint" of its id (returner-v3-1, P200: OR-12394). A part a site paints its own way (a barrow's forecourt) stays.
  private static named(screen: Screen, fits?: (kind: SceneKind) => boolean): Named | undefined {
    const named = SceneKinds.of(screen, fits), kind = named?.kind;
    const room = !!kind && !kind.ground && !kind.unpainted && !kind.covered;
    return room && screen.place.open && !named.part ? undefined : named;
  }
  // Under a roof or under the ground, a painting of a room of the kind, not of the country (the owner, 4 November:
  // the cellar's page had only words where a picture should be): a taproom by a tankard on its shelf, a crypt by a
  // skull, a tower's hall by its stair; none where nothing in the corpus is of the kind (a forge, the rat-runs, a
  // spiders' brood), which the page draws as a dim ground (the owner, 7 November: a dark room is better than a
  // cathedral for a taproom). With no kind, a site's deep rooms are its vaults and stairs; elsewhere, nothing.
  static inside(screen: Screen): string | undefined {
    const own = this.authored(screen);
    if (own) { return own; }
    const at = { roofed: this.roofed(screen), underground: !!screen.place.underground };
    const named = this.named(screen, k => !!SceneKinds.painted(k, at));
    // A room's paintings keep to the season as the country's do (a tower's top in frost had stood for a summer room).
    const season = /; (\w+)$/.exec(screen.date?.long ?? '')?.[1];
    const known = named && SceneKinds.views(named, at);
    const site = screen.path.some(p => p.kind === 'site');
    const kind = known && this.varied(this.seasonal(known, season), screen, named!);
    // Deep in a site, a kind whose commissioned rooms do not fit the place (a scrivener's window four levels down) is
    // the site's vaults and passages, as one of no kind is (the old masters had fitted: Commissioned).
    if (known && (kind || !(at.underground && site))) { return kind; }
    // A place in the open is never a room (OR-1140: a fen in rain, nothing of the country fitting its sky, had been
    // shown a hearth): nothing, and the page draws a dim ground.
    if (!at.roofed && !at.underground) { return undefined; }
    const views = at.underground ? this.within[site ? 'underground:site' : 'underground'] : this.within.indoors;
    return this.pick(views ?? [], screen.place.id, screen);
  }
  // What the scene shows: the country, or a room of its kind; in the dark the same room, which the page draws barely
  // seen (SceneSurface); or nothing, where nothing fits, and the page shows a dim ground in its place.
  // One place's paintings at other lights, seasons or weather are one family (OR-446): a base and its suffix
  // (harbor and harbor-rain, keep-tower and keep-tower-winter), named so by the painter. The page dissolves one into
  // another of its family over a few seconds, where the sky turns over the place, and cuts to another place's.
  static readonly variants: readonly string[] = ['dawn', 'dusk', 'night', 'spring', 'summer', 'autumn', 'winter',
    'rain', 'fog', 'mist', 'snow', 'storm'];
  static family(painting: string): string {
    const m = /^(.+)-([a-z]+)$/.exec(painting);
    return m && this.variants.includes(m[2]!) ? m[1]! : painting;
  }
  // Whether going from one painting to another, at one place, is a dissolve: two of one family, not the same one.
  static dissolves(from: string | undefined, to: string | undefined): boolean {
    return !!from && !!to && from !== to && this.family(from) === this.family(to);
  }
  static seen(screen: Screen): string | undefined {
    const lit = screen.dark ? { ...screen, dark: false } : screen;
    return (screen.dark && !this.enclosed(lit) ? this.of(screen) : undefined) ?? this.of(lit) ?? this.inside(lit);
  }
  // Whether the scene is shown from within, its sky unseen (Atmospheres.sky, so that the weather is drawn only where
  // the outside is seen): under a roof or the ground; or a place in the open painted as a room, a kind seen from
  // within (Levan's store and Finnan's house off the market-place, not said to be indoors, had had the rain falling
  // in them on the Spectrum: the owner, 1 December, "close to P0 in terms of immersion break"), or one no country fits
  // and a room is shown in its place. A kind of the open whose own paintings were all old masters (unpainted: a hut) is
  // shown as the land it lies in, so its sky is seen (OR-10375).
  static indoor(screen: Screen): boolean {
    const lit = screen.dark ? { ...screen, dark: false } : screen;
    return this.enclosed(lit) || (!this.of(lit) && !!this.inside(lit));
  }
  // Under a roof, or of a kind seen from within: its own room by night too, never the country's moon.
  private static enclosed(screen: Screen): boolean {
    const kind = this.roofed(screen) ? undefined : this.named(screen)?.kind;
    return this.roofed(screen) || (!!kind && !kind.ground && !kind.unpainted);
  }
  // Or said itself to be indoors: the old corn-store, in the town's open, had been shown as the granary from outside.
  static roofed(screen: Screen): boolean {
    return !!screen.place.underground || !!screen.place.indoors
      || (!screen.place.open && screen.path.some(p => p.kind === 'building' || p.kind === 'level'));
  }
  private static where(screen: Screen): 'site' | 'settlement' | 'wild' {
    const kinds = screen.path.map(p => p.kind);
    return kinds.includes('site') ? 'site' : kinds.includes('settlement') ? 'settlement' : 'wild';
  }
  // A room's painting, unlike its neighbours' (the owner and two playtests, 7 November: every barrow room had one
  // painting): within one site or settlement, the rooms its words name differently (the crypt, the ossuary, the vault)
  // are given the kind's paintings in turn from one the site is given; any other, by its own id. The sky is not seen
  // from a room (PaintedSky judges none by it): where none fits the weather too, those that fit the hour. A great
  // church, whose one painting is in the sun, had been a dim ground on a foggy day (OR-14052).
  private static varied(all: string[], screen: Screen, named: Named): string | undefined {
    const fit = all.filter(v => Fits.fits(screen, v)), views = fit.length ? fit : all.filter(v => Fits.fair(screen, v));
    const within = [...screen.path].reverse().find(p => p.kind === 'site' || p.kind === 'settlement');
    const turn = named.word ? named.kind.words.indexOf(named.word) : -1;
    if (!views.length || !within || turn < 0) { return this.pick(views, screen.place.id); }
    return views[(this.hash(within.id) + turn) % views.length];
  }
  // One of a kind's paintings, the same for a place each time; none from an empty list.
  // Where the place is given, only those that do not show what it denies (see Fits): none, if none fits.
  private static pick(all: string[], id: string, screen?: Screen): string | undefined {
    const views = screen ? this.own(screen, all.filter(v => Fits.fits(screen, v))) : all;
    return views.length ? views[this.spread(id) % views.length] : undefined;
  }
  private static fair(all: string[], screen: Screen): string | undefined {
    const views = all.filter(v => Fits.fair(screen, v));
    return views.length ? views[this.spread(screen.place.id) % views.length] : undefined;
  }
  // Of those that fit, the ones painted in the sky's own weather where there are any (rain in the rain, fog in the
  // fog): a town's lane in fog had stood for its market-place in rain with the lane in rain beside it.
  static own(screen: Pick<Screen, 'weather'>, views: string[]): string[] {
    const own = views.filter(v => this.wet(v, screen));
    return own.length ? own : views;
  }
  private static wet(view: string, screen: Pick<Screen, 'weather'>): boolean {
    const sky = this.weathers.find(([said]) => said.test(screen.weather ?? ''))?.[1];
    return !!sky && sky.test(Fits.looked(view)?.weather ?? '');
  }
  private static readonly weathers: [RegExp, RegExp][] = [[/rain|storm|drizzle|squall|sleet|gale/, /rain|storm/],
    [/fog|mist/, /fog|mist/], [/snow/, /snow/]];
  // A painting of a season (data/paintings/scenery.json: spring, summer, autumn, winter) is shown only in it: an autumn
  // lake had nothing to keep it from a spring morning. Only winter's are preferred in their season.
  private static seasonal(views: string[], season?: string): string[] {
    const cold = views.filter(v => this.winter.has(v));
    if (season === 'winter' && cold.length) { return cold; }
    return views.filter(v => !Object.entries(this.seasons).some(([s, own]) => s !== season && own.has(v)));
  }
  // Those of a list painted in the sky's own weather, in any season but winter; none in winter.
  private static skied(views: string[], screen: Screen, season?: string): string[] {
    return season === 'winter' ? [] : views.filter(v => !this.winter.has(v) && this.wet(v, screen));
  }
  // Those of a list painted in no season.
  private static timeless(views: string[]): string[] {
    return views.filter(v => !Object.values(this.seasons).some(own => own.has(v)));
  }
  private static get seasons(): Record<string, ReadonlySet<string>> { return this.read().seasons; }
  // The setting's scenery (src/ports/presentation-resources.ts), read when asked, made once for each: only the owner's
  // commissioned paintings (Commissioned).
  private static made?: { of: SceneryTable; views: Record<string, string[]>; within: Record<string, string[]>;
    approaches: Record<string, string[]>; winter: Set<string>; winterOpen: string[];
    places: Record<string, string | string[]>; seasons: Record<string, ReadonlySet<string>> };
  private static read(): NonNullable<typeof Scenery.made> {
    const of = PresentationResources.scenery();
    if (this.made?.of !== of) {
      const winter = new Set(of.winter);
      this.made = { of, views: Commissioned.lists(of.views), within: Commissioned.lists(of.within),
        approaches: Commissioned.lists(of.approaches), winter, winterOpen: Commissioned.only(of.winterOpen),
        places: Commissioned.places(of.places), seasons: { winter, spring: new Set(of.spring),
          summer: new Set(of.summer), autumn: new Set(of.autumn) } };
    }
    return this.made;
  }
  // The hash, its bits mixed, so that a few ids alike but for their ends (a barrow's rooms) fall apart.
  private static spread(text: string): number {
    return Math.imul(this.hash(text), 2654435761) >>> 16;
  }
  static hash(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 16777619); }
    return h >>> 0;
  }
}
