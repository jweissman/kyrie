import { EntityIndex, ModuleWriter, type Objective, Spatial } from 'kyr-lang';
import { type ChainLink, Processes, type ProcessView } from '../process';
import type { CampaignView } from '../campaign-view';
import { ActPrice, type Price } from './act-price';
import { type ActReach, type ActShut, ActWays } from './act-ways';
import type { BandBy } from './band-known';
import { AimLeading } from './aim-lead';
import { AimPlaced } from './aim-placed';
import { AimSought } from './aim-sought';
import { AimTold } from './aim-told';
import { CompanyRecall } from './company-recall';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { Outmatched } from './outmatched';
import { PlayerRevision } from './player-revision';
import { RegionIds } from '../region-ids';

// One thing to be done: where, and what (an act by its schema, and whom it asks along; a thing to be had and whoever
// sells it; or what bars a way). hope: a room gone to because what is wanted may be in it.
export interface ActStep {
  at: string; act?: string; whom?: string; thing?: string; seller?: string; hope?: true;
}
// Why nothing known brings what is wanted: a place with no way to it that the company knows; something whose
// whereabouts it does not know; what shuts a way; what bears on the aim done nowhere in particular, or not to be
// done here as things stand; a fight that could
// end it on the only way; or nothing that brings it at all.
export type ActStop = { kind: 'no way'; at: string } | { kind: 'unknown'; what: string } | ({ kind: 'shut' } & ActShut)
  | { kind: 'unplaced'; act: string } | { kind: 'not now'; act: string } | ({ kind: 'deadly'; at: string } & Partial<{ band: string; by: BandBy }>)
  | { kind: 'no act' };
// What the search says: the step to take now and the first place on the way to it (none where it is taken here), with
// what the whole costs; or what stopped it, and the step it would have been where that is a fight that could end the
// company. idle: come to where the aim is, with nothing known to do for it there.
export interface ActFound { step?: ActStep; idle?: true; first?: string; price?: Price; stopped: readonly ActStop[] }
// beyond: the place that a step goes toward, where no way known comes to it.
interface Way { step: ActStep; reach: ActReach; beyond?: string }
interface Plan { price: Price; ways: readonly Way[] }

// The next step of an aim by one search back from what it wants, through the acts that the company knows of, to one
// that can be done now (DR-704, OR-14208): each with what it asks first, where it is done and what the way there costs.
// It leads nobody yet: it is asked beside AimLeading.step, and the differences are read (scripts/census/aim-beside.ts).
// What is dark, dear, guarded, shut or far is a price or something wanted first, and no case here. An unseen room is an
// act that may give what is nowhere known to be had, and comes behind all that is known to give, unless that is deadly.
export class ActSearch {
  private readonly ways: ActWays;
  private readonly process: ProcessView;
  private readonly stops = new Map<string, ActStop>();
  private constructor(private readonly campaign: CampaignView, private readonly here: string,
    private readonly def: Objective) {
    this.ways = new ActWays(campaign, here, def);
    this.process = Processes.of(campaign, def);
  }
  static of(campaign: CampaignView, here: string, def: Objective): ActFound {
    return PlayerRevision.of(campaign).reading(`act search|${def.id}|${here}`,
      () => new ActSearch(campaign, here, def).found());
  }
  // The fights on the way of each plan are weighed before it is believed, and the next best plan made; so many of them
  // and no more.
  private static readonly plans = 24;
  private found(): ActFound {
    let plan = this.plan();
    for (let n = 0; plan && n < ActSearch.plans && this.weighed(plan); n++) { plan = this.plan(); }
    const way = plan && ActPrice.least(plan.ways, w => w.reach.price);
    if (!plan || !way) { return { stopped: this.stopped() }; }
    return (plan.price[0] ? this.manned(way, plan.price) : undefined) ?? this.going(way, plan.price);
  }
  private weighed({ ways }: Plan): boolean {
    return ways.map(w => this.ways.weighed(w.reach) || (!!w.beyond && this.ways.reckoned(w.beyond))).includes(true);
  }
  private going(way: Way, price: Price): ActFound {
    const [opener] = way.reach.opens, step: ActStep = opener ?? way.step;
    const first = ActWays.legs(opener ? this.ways.to(opener.at)! : way.reach)[0]?.to;
    const idle = way.step.act === ActSearch.stood;
    const stopped: ActStop[] = price[0] ? [...this.stopped(), this.deadly(way)]
      : idle ? this.stopped() : [];
    return { step, ...first ? { first } : {}, price, ...idle ? { idle } : {}, stopped };
  }
  // A fight that could end the company asks for hands, as a way shut asks for its opener: whoever it knows of who would
  // come for the coin it has, where a way goes to them.
  private manned(to: Way, price: Price): ActFound | undefined {
    const hand = Outmatched.hand(this.campaign), reach = hand && this.ways.to(hand.at);
    if (!reach || reach.price[0]) { return undefined; }
    const step: ActStep = { at: hand.at, act: ActSearch.asked, whom: hand.who };
    return { ...this.going({ step, reach }, price), stopped: [this.deadly(to)] };
  }
  // Where on the way that is, with whom, and how the company knows of them.
  private deadly({ reach, beyond }: Way): ActStop {
    const on = [...ActWays.legs(reach).map(l => l.to), ...beyond ? [beyond] : []];
    const [at, by] = on.map(id => [id, this.ways.feared(id)] as const).find(([, f]) => f) ?? [beyond ?? reach.at];
    return { kind: 'deadly', at, ...by };
  }
  private static readonly asked = 'hire';
  private stopped(): ActStop[] {
    const stops = [...this.stops.values(), ...this.ways.shut.map(s => ({ kind: 'shut' as const, ...s }))];
    return stops.length ? stops : [{ kind: 'no act' }];
  }
  private stop(stop: ActStop, of: string): undefined {
    this.stops.set(`${stop.kind}|${of}`, stop);
    return undefined;
  }

  private plan(): Plan | undefined {
    this.stops.clear();
    this.rooms.clear();
    const { every } = this.process.waitsOn, known = this.known(every?.wants ?? new Map());
    const best = this.least([...every?.ends ?? [], ...this.told()], known) ?? this.named(known);
    return best && !best.price[1] ? best : this.routed() ?? this.sure(known) ?? this.hopeful(known) ?? best;
  }
  // Hoping, toward where its author says before anywhere else, where no way known comes to that.
  private hopeful(known: ReadonlyMap<string, Plan>): Plan | undefined {
    const { said } = this, on = this.untried.filter(id => id === said && !this.ways.to(id));
    const plan = this.least(this.go(on), known);
    return plan?.price[0] ? undefined : plan;
  }
  // The way its author says that it is gone to by, not taken yet: as good as known, and so before anything hoped for.
  private routed(): Plan | undefined {
    const { campaign, here, process: { target: t } } = this, by = t?.routeTo;
    const to = CompanyRecall.toward(campaign, t) ?? '';
    return !t || !by || by === t.actionAt || by === here || CompanyRecall.of(campaign).been(to)
      || AimLeading.there(campaign, KnownWays.stand(campaign, here), t) ? undefined
      : this.priced({ act: 'go', at: by, asks: [] }, new Map());
  }
  // What else a process says is wanted: a place to be searched, seen or stood in, a teacher, a thing to be fetched.
  private told(): ChainLink[] {
    const { searched, learned, reached, teachers, fetched, supply, every } = this.process.waitsOn;
    const { campaign: c, here } = this, kinds = supply.sold.length ? [...supply.kinds] : [];
    const placed = AimPlaced.of(c, this.def), waited = placed ? undefined : AimPlaced.waited(c, this.def);
    return [...this.at('search', searched), ...this.at('gather', supply.grown),
      // What is seen there only once something is done first is one of the acts that end it already (ProcessLinks).
      ...this.at('learn', learned.filter(id => !every?.ends.some(l => l.at === id)
        && (id !== here || !CompanyRecall.of(c).been(id)))),
      ...this.at('reach', reached.filter(id => id !== here)), ...kinds.map((thing): ChainLink => ({ thing, asks: [] })),
      ...[...teachers, ...fetched].filter(id => CompanyRecall.where(c, id) !== here)
        .map((id): ChainLink => ({ act: 'see', whom: [id], asks: [] })),
      // Where it comes true of itself once the company stands there, or is waited for.
      ...this.at('go', placed ? [placed.place] : []), ...this.at('await', waited?.next ?? [])];
  }
  private at(act: string, places: readonly string[]): ChainLink[] { return places.map(at => ({ act, at, asks: [] })); }
  // With no act that brings it: where its author or its words say that it is; and come there, the rooms of its site.
  private named(known: ReadonlyMap<string, Plan>): Plan | undefined {
    // Never back to where it has been in the site it stands in, or came into that by.
    const { names, mine, campaign } = this, recall = CompanyRecall.of(campaign);
    const on = names.filter(id => id !== this.here && !(mine && recall.been(id) && this.of(id, mine)));
    return this.least(this.go(this.untried), known) ?? this.hoped() ?? this.least(this.go(on), known)
      ?? this.stood(names);
  }
  // Or, with nothing but hope of what brings it, a place so named and not tried yet, where a way known goes to it.
  private sure(known: ReadonlyMap<string, Plan>): Plan | undefined {
    // In the dark there, what is there is still to be seen.
    if (this.said === this.here && CompanyRecall.of(this.campaign).dim(this.here)) { return this.stood([this.here]); }
    // Where its author says, before any other place that bears on it.
    const { untried, said } = this;
    return this.surely(untried.filter(id => id === said), known) ?? this.surely(untried, known);
  }
  private surely(ids: readonly string[], known: ReadonlyMap<string, Plan>): Plan | undefined {
    const { byId } = EntityIndex.of(this.campaign.module.entities);
    // A house or a town so named is come to where the nearest place known in it is.
    const near = ids.filter(id => !this.ways.to(id)).flatMap(id => this.near(id, !!AimSought.site(byId, id)) ?? [])
      .map((way): Plan => ({ price: way.reach.price, ways: [way] }));
    const plan = ActPrice.least([...near, this.least(this.go(ids), known)].flatMap(p => p ?? []), p => p.price);
    return plan && !plan.price[1] ? plan : undefined;
  }
  private get names(): string[] {
    const { said } = this, { places, about } = this.process;
    return [...new Set([...said ? [said] : [], ...places, ...about])];
  }
  // Where its author says that it is done, or where whoever it is of was last known to be.
  private get said(): string | undefined { return CompanyRecall.toward(this.campaign, this.process.target); }
  // Not been to yet; or the one its author says, until it has been left twice with nothing done there and no news
  // since: but never where the company has gone in by it.
  private get untried(): string[] {
    const recall = CompanyRecall.of(this.campaign), { said } = this;
    return this.names.filter(id => id !== this.here && (!recall.been(id)
      || (id === said && !recall.idle(id) && !this.come)));
  }
  // The site that the company is in.
  private get mine(): string | undefined {
    return AimSought.site(EntityIndex.of(this.campaign.module.entities).byId, this.here);
  }
  // Whether a place is of a site, or is where that is gone into from.
  private of(id: string, site: string): boolean {
    const { byId } = EntityIndex.of(this.campaign.module.entities);
    return [id, ...this.ways.beside(id)].some(at => AimSought.site(byId, at) === site);
  }
  // Whether the company is come to where its author says, or gone in by it: in the site that holds what is waited on,
  // where the place said is the one that it is gone into from.
  private get come(): boolean {
    const { mine, said, process: { places, waitsOn } } = this, { byId } = EntityIndex.of(this.campaign.module.entities);
    return AimLeading.there(this.campaign, KnownWays.stand(this.campaign, this.here), this.process.target)
      || (!!mine && !!said && this.of(said, mine)
        && [...places, ...waitsOn.reached].some(id => id !== said && AimSought.site(byId, id) === mine));
  }
  private go(ids: readonly string[]): ChainLink[] { return ids.map(id => ({ act: 'go', whom: [id], asks: [] })); }
  private least(links: readonly ChainLink[], known: ReadonlyMap<string, Plan>): Plan | undefined {
    return ActPrice.least(links.flatMap(l => this.priced(l, known) ?? []), p => p.price);
  }
  // Where the aim is come to already: here, with nothing known to do for it.
  private static readonly stood = 'stand';
  private stood(named: readonly string[]): Plan | undefined {
    const { byId } = EntityIndex.of(this.campaign.module.entities), mine = AimSought.site(byId, this.here);
    return named.some(id => CompanyRecall.where(this.campaign, id) === this.here) || (mine && this.sites().has(mine))
      ? this.priced({ act: ActSearch.stood, at: this.here, asks: [] }, new Map()) : undefined;
  }

  // What each thing wanted costs to have, by the cheapest of what brings it: what asks nothing first, then what asks
  // that, and on until nothing more is come to or gets cheaper.
  private known(wants: ReadonlyMap<string, readonly ChainLink[]>): ReadonlyMap<string, Plan> {
    const known = new Map<string, Plan>();
    for (let more = true, n = 0; more && n <= wants.size; n++) {
      more = false;
      for (const [key, links] of wants) {
        const was = known.get(key), best = this.least(links, known);
        if (best && (!was || ActPrice.less(best.price, was.price))) { known.set(key, best); more = true; }
      }
    }
    return known;
  }
  // An act with all that it asks first, each by the cheapest that would do; its own step only where it asks nothing.
  private priced(link: ChainLink, known: ReadonlyMap<string, Plan>): Plan | undefined {
    const asks = link.asks.map(any => ActPrice.least(any.flatMap(k => known.get(k) ?? []), p => p.price));
    if (asks.some(p => !p)) { return undefined; }
    const own = this.placed(link), first = asks as Plan[];
    // What only brings others about (a rule) is done nowhere itself.
    if (!own && (link.act || link.thing || link.at || !first.length)) { return undefined; }
    return { price: [...first.map(p => p.price), ...own ? [own.reach.price] : []].reduce((a, b) => ActPrice.plus(a, b)),
      ways: first.length ? first.flatMap(p => p.ways) : [own!] };
  }
  // Where the company knows an act is done, or a thing is to be had; else where it may hope to come on it.
  private placed({ act, at, whom, of, thing, anyone, asks }: ChainLink): Way | undefined {
    if (thing) {
      const had = this.ways.source([thing]);
      return had ? { step: had, reach: this.ways.to(had.at)! } : this.hope(undefined, thing);
    }
    // Done with somebody that nothing it asks names: a thing is sold to whoever buys it, not where it lies.
    if (anyone && !at && !whom?.length) { return this.stop({ kind: 'unplaced', act: act ?? '' }, act ?? ''); }
    const { byId } = EntityIndex.of(this.campaign.module.entities), bound = Object.values(of ?? {});
    const who = whom?.[0] ?? bound.find(id => byId.has(id) && !byId.get(id)!.space);
    const place = at ?? bound.find(id => byId.get(id)?.space) ?? (who && CompanyRecall.where(this.campaign, who));
    if (!place) { return who ? this.hope(undefined, who) : this.stop({ kind: 'unplaced', act: act ?? '' }, act ?? ''); }
    // What is done in a place that the aim does not name, and that nobody has told of, is known to nobody.
    const met = !!who && CompanyRecall.where(this.campaign, who) === place;
    if (act && !met && !this.heard(place)) { return this.stop({ kind: 'unknown', what: act }, act); }
    if (act && !asks.length && this.waits(act, place, bound)) { return this.stop({ kind: 'not now', act }, act); }
    const reach = this.ways.to(place);
    const known: Way | undefined = reach && { step: { at: place, ...act ? { act } : {} }, reach };
    // By a way that could end the company only where no room unseen may be another way round; and where the fight is in
    // the very place, none is.
    return known && (!known.reach.price[0] || this.ways.feared(place)) ? known
      : ActPrice.least([known, this.hope(place, place)].flatMap(w => w ?? []), w => w.reach.price);
  }
  private heard(place: string): boolean {
    const { about, places, target: t } = this.process, { byId } = EntityIndex.of(this.campaign.module.entities);
    const named = [...about, ...places, ...[t?.actionAt, t?.routeTo].flatMap(id => id ?? [])];
    return place === this.here || this.ways.known.told(place)
      || named.some(id => id === place || AimSought.site(byId, place) === id);
  }
  // An act of the place the company stands in that nothing offers it there: no step, whatever its schema says.
  private waits(act: string, place: string, of: readonly string[]): boolean {
    const { campaign: c } = this;
    return place === this.here && place === Knowing.here(c) && ActSearch.acts(c).has(act)
      // In the dark, what is to be done there is still to be seen.
      && !CompanyRecall.of(c).dim(place)
      && !PlayerRevision.of(c).offered.map(o => o.id.split(/[(),]/)).some(([id, ...args]) => id === act
        && of.every(x => args.includes(x)));
  }
  private static acts(c: CampaignView): ReadonlySet<string> {
    return PlayerRevision.of(c).reading('acts by name', () => new Set(c.module.actions.map(a => a.id)));
  }
  private hope(place: string | undefined, what: string): Way | undefined {
    const room = this.soundest(place);
    // A place beyond the company is so before any way to it is known.
    if (room && place) { return { ...room, beyond: place, reach: this.dearer(room.reach, this.ways.dread(place)) }; }
    return room ?? this.stop(place ? { kind: 'no way', at: place } : { kind: 'unknown', what }, what);
  }
  // The first of these that is no way into a fight that could end the company; with none, the cheapest.
  private soundest(place?: string): Way | undefined {
    const all: Way[] = [];
    for (const one of this.ahead(place)) {
      if (one && !one.reach.price[0]) { return one; }
      if (one) { all.push(one); }
    }
    return ActPrice.least(all, w => w.reach.price);
  }
  private *ahead(place?: string): Generator<Way | undefined> {
    if (!place) { yield this.unseen(this.sites()); return; }
    const { byId } = EntityIndex.of(this.campaign.module.entities), site = AimSought.site(byId, place);
    yield this.toward(place);
    if (site) { yield this.unseen(new Set([site])); }
    yield this.near(place, !!site);
  }
  // On the way to a place that no way known comes to: as far as it was told of, or a place not yet seen that it is gone
  // to from, as its author laid it.
  private toward(place: string): Way | undefined {
    const { campaign: c, here } = this;
    const told = AimTold.stretch({ campaign: c }, here, place) ?? AimLeading.told(c, here, [place]).at(-1);
    const reach = told && this.ways.to(told);
    if (reach) { return { step: { at: told, act: 'go' }, reach }; }
    const from = new Set(AimLeading.joins(c).get(place) ?? []);
    return this.nearest(this.fresh().filter(id => from.has(id)), ActPrice.hope);
  }
  // Or as near as the ways known go: anywhere in it, where it is a town or a site; else in the building or the town
  // that it is in, but for a room of a site. None where the company stands in that already.
  private near(place: string, sited: boolean): Way | undefined {
    const { byId } = EntityIndex.of(this.campaign.module.entities);
    const whole = Spatial.ancestry(byId, place).filter(e => e.id === place
      || (!sited && ActSearch.wholes.has(e.space?.kind ?? '')))
      .find(e => this.ways.places.some(id => KnownWays.within(byId, id, e.id)));
    return !whole || KnownWays.within(byId, this.here, whole.id) ? undefined
      : this.nearest(this.ways.places.filter(id => KnownWays.within(byId, id, whole.id)), ActPrice.none);
  }
  private static readonly wholes = new Set<string>(['building', 'settlement']);
  private nearest(places: readonly string[], more: Price): Way | undefined {
    const at = ActPrice.least(places, id => this.ways.to(id)!.price), reach = at ? this.ways.to(at) : undefined;
    return at && reach ? { step: { at, ...more[1] ? { hope: true } : { act: 'go' } }, reach: this.dearer(reach, more) }
      : undefined;
  }
  private fresh(): string[] {
    const recall = CompanyRecall.of(this.campaign);
    return this.ways.places.filter(id => id !== this.here && !recall.been(id) && !RegionIds.wayIn(id));
  }
  private hoped(): Plan | undefined {
    const room = this.unseen(this.sites());
    return room && { price: room.reach.price, ways: [room] };
  }
  // The nearest room of these sites that the company has not been in and could go to.
  private unseen(sites: ReadonlySet<string>): Way | undefined {
    const key = [...sites].join(), was = this.rooms.get(key);
    if (was) { return was.way; }
    const on = this.fresh().filter(id => [...this.within([id])].some(site => sites.has(site)));
    const way = this.nearest(on, ActPrice.hope);
    this.rooms.set(key, { way });
    return way;
  }
  // Those of each plan, asked for by every act of it that is done nowhere known.
  private readonly rooms = new Map<string, { way?: Way }>();
  private dearer(reach: ActReach, by: Price): ActReach { return { ...reach, price: ActPrice.plus(reach.price, by) }; }
  // The sites that the aim names, or names a room of; with none, the one that the company is in.
  private sites(): ReadonlySet<string> {
    const { about, places, target } = this.process, mine = this.within([this.here]);
    const ids = [...about, ...places, ...[target.actionAt, target.routeTo].flatMap(id => id ?? [])];
    const sites = this.within(ids);
    // A place it names may be the mouth of one: the hillside before a hold, and never an adventure's way in.
    // One that is of peaceable people alone says nothing of the site it is read in.
    return sites.size || this.folk ? sites : mine.size ? mine
      : this.within(ids.flatMap(id => this.ways.beside(id).filter(to => !RegionIds.wayIn(to))));
  }
  private get folk(): boolean {
    const { world: w } = this.campaign, { about, places } = this.process;
    return !places.length && !!about.size && w.relates('peaceable')
      && [...about].every(id => w.test(ModuleWriter.call('peaceable', id)));
  }
  private within(places: readonly string[]): ReadonlySet<string> {
    const { byId } = EntityIndex.of(this.campaign.module.entities);
    return new Set(places.flatMap(id => AimSought.site(byId, id) ?? []));
  }
}
