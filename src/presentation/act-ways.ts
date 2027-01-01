import type { Objective } from 'kyr-lang';
import { Keepers, WayBars, WayFinds, type WayInfo } from '../process';
import type { CampaignView } from '../campaign-view';
import { ActPrice, type Price } from './act-price';
import { AimMeans } from './aim-means';
import { type BandBy, BandKnown } from './band-known';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { FightBudget } from './fight-budget';
import { Guarded } from './guarded';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { Means } from './means';
import { Outmatched } from './outmatched';
import { Overland } from './overland';
import { PriceHeap } from './price-heap';
import { Stranded } from './stranded';
import { VisitedPlaces } from './visited-places';

// Something to be done or fetched before a way opens, and where: the thing worked, or a kind of thing to be had.
export interface ActOpener { at: string; thing: string; seller?: string }
// A place as it can be come to from where the company stands: what the way costs, the place before it on the way, and
// what is to be opened first along it.
export interface ActReach { at: string; price: Price; from?: ActReach; opens: readonly ActOpener[] }
// Why a way that the company knows cannot be gone: its two ends, what bars it where something does, and what would open
// it that is to be had nowhere the company knows.
export interface ActShut { from: string; to: string; bar?: string; needs?: readonly string[] }
type Tree = ReadonlyMap<string, ActReach>;
type Asked = Pick<ActReach, 'price' | 'opens'>;
// What a way asks: something worked where it is, an hour waited for, or what would open it, by any of these kinds.
// said: the way itself asks for them, and so the page says at its foot who sells them (Threshold).
interface Bar { bar?: string; worked?: ActOpener; hour?: true; needs: readonly string[]; said?: boolean }

// The ways the company knows, each with its price (ActPrice), for the search back from an aim (ActSearch): nothing here
// is a case of its own. A way shut is one that asks for its opener, where that is known; a way through dwellers costs
// what they might do. What a fight costs is worked out only of the ways a plan goes by (weighed), since it is played
// out.
export class ActWays {
  readonly shut: ActShut[] = [];
  private readonly weights = new Map<string, Price>();
  private readonly bars = new Map<string, Bar>();
  private readonly had = new Map<string, readonly ActOpener[]>();
  private readonly graph: Map<string, WayInfo[]>;
  private tree: Tree;
  readonly known: BandKnown;
  constructor(private readonly campaign: CampaignView, readonly here: string, aim?: Objective) {
    this.known = new BandKnown(campaign, aim);
    this.graph = KnownWays.graph(campaign, false, true, true);
    // Twice, what would open a way being somewhere that the first search comes to.
    this.tree = this.searched(new Map());
    if (this.bars.size) { this.tree = this.searched(this.tree); }
  }
  to(place: string): ActReach | undefined { return this.tree.get(place); }
  // The places next to this one, by the ways the company knows.
  beside(place: string): readonly string[] { return (this.graph.get(place) ?? []).map(w => w.to); }
  // Every place the company knows a way to that it could go.
  get places(): readonly string[] { return [...this.tree.keys()]; }
  // The places of a way, from the first after where the company stands.
  static legs(reach: ActReach): readonly { from: string; to: string }[] {
    const legs: { from: string; to: string }[] = [];
    for (let r = reach; r.from; r = r.from) { legs.unshift({ from: r.from.at, to: r.at }); }
    return legs;
  }
  // Weighs the dwellers and the snares on a way; whether anything of it costs something that was not weighed before.
  weighed(reach: ActReach): boolean {
    let more = false;
    for (const { from, to } of ActWays.legs(reach)) {
      const key = ActWays.key(from, to);
      if (this.weights.has(key)) { continue; }
      const price = this.weigh(() => this.danger(from, to));
      this.weights.set(key, price);
      more ||= price !== ActPrice.none;
    }
    // An opener costs what the way to it does now, and no longer what it did before that was weighed.
    const opened = [...this.tree.values()].some(r => r.opens.length);
    if (more) { this.tree = this.searched(opened ? this.searched(new Map()) : this.tree); }
    return more;
  }
  // The same of a place that no way known comes to: whether its dwellers could end the company, once weighed.
  dread(place: string): Price { return this.weights.get(place) ?? ActPrice.none; }
  reckoned(place: string): boolean {
    if (this.weights.has(place)) { return false; }
    this.weights.set(place, this.weigh(() => (this.dreaded(place) ? ActPrice.deadly : ActPrice.none)));
    return this.dread(place) !== ActPrice.none;
  }
  // By whom a place could end the company, and how it knows of them: the first that a fight of it would be so with.
  feared(place: string): { band: string; by: BandBy } | undefined {
    const c = this.campaign;
    for (const band of Keepers.bands(c, place)) {
      const by = this.known.of(band);
      if (by && this.dreads(place, band)) { return { band, by }; }
    }
    return undefined;
  }
  // So many fights are played out for a page and no more, a fight near the line of its odds taking up to 192 of them:
  // one they leave open may go hard, and goes on being weighed at the next page, each fight played being kept.
  private static readonly fights = 24;
  private readonly budget = new FightBudget(ActWays.fights, Infinity);
  private weigh(price: () => Price): Price { return FightBudget.within(this.budget, price) ?? ActPrice.risky; }
  private dreaded(place: string): boolean {
    const given = Keepers.bands(this.campaign, place).filter(b => this.known.of(b) === 'giver');
    return Guarded.dread(this.campaign, place, b => ![undefined, 'giver'].includes(this.known.of(b))).answer()
      || given.some(b => Outmatched.over(this.campaign, b));
  }
  // What is known only from whoever gave the aim is as they would say it.
  private dreads(place: string, band: string): boolean {
    return this.known.of(band) === 'giver' ? Outmatched.over(this.campaign, band)
      : Guarded.dread(this.campaign, place, b => b === band).answer();
  }
  private static key(from: string, to: string): string { return `${from}\u0000${to}`; }
  // Only by what the company knows of (BandKnown): a giver's warning says of a band that it is beyond one alone, and
  // nothing of a fight less than that; and what a way's row says of its snare or of its site is said where it starts.
  private danger(from: string, to: string): Price {
    const c = this.campaign, way = [from, to], stood = this.known.stood(from);
    // Asked of a way with a snare on it, or no way back, alone: each such reading groups every way the company knows.
    const snared = stood && (this.graph.get(from) ?? []).some(w => w.to === to && (w.oneWay || !!w.snare || !!w.harm));
    if ((snared && Stranded.fells(c, way)) || this.dreaded(to) || (stood && Guarded.ward(c, to, from).answer())) {
      return ActPrice.deadly;
    }
    return (snared && (Stranded.risked(c, way) || Stranded.on(c, way))) || this.known.lurks(from, to)
      || Guarded.dreading(c, to, b => ![undefined, 'giver'].includes(this.known.of(b))) !== undefined
      ? ActPrice.risky : ActPrice.none;
  }
  // The cheapest way to every place from here (Dijkstra's, by the order of prices). had: an earlier search, for where
  // an opener can be come to.
  private searched(had: Tree): Tree {
    const open = new PriceHeap<ActReach>(), done = new Map<string, ActReach>(), best = new Map<string, Price>();
    open.put({ at: this.here, price: ActPrice.none, opens: [] });
    this.shut.length = 0;
    for (let reach = open.take(); reach; reach = open.take()) {
      if (done.has(reach.at)) { continue; }
      done.set(reach.at, reach);
      for (const way of this.graph.get(reach.at) ?? []) {
        const next = done.has(way.to) ? undefined : this.gone(reach, way, had), was = best.get(way.to);
        if (next && (!was || ActPrice.less(next.price, was))) { best.set(way.to, next.price); open.put(next); }
      }
    }
    return done;
  }
  private gone(from: ActReach, way: WayInfo, had: Tree): ActReach | undefined {
    const asks = this.asked(way, had);
    if (!asks) { return undefined; }
    const leg = this.leg(way);
    const weight = this.weights.get(ActWays.key(way.from, way.to)) ?? ActPrice.none;
    return { at: way.to, from, price: [leg, weight, asks.price].reduce((a, b) => ActPrice.plus(a, b), from.price),
      opens: asks.opens.length ? [...from.opens, ...asks.opens] : from.opens };
  }
  // How long each way takes, read once: the same ways are gone over for each search.
  private readonly took = new Map<WayInfo, Price>();
  private leg(way: WayInfo): Price {
    const was = this.took.get(way), leg = was ?? ActPrice.minutes(Overland.minutes(this.campaign, way));
    if (!was) { this.took.set(way, leg); }
    return leg;
  }
  // A wait for night or for day is at the most about so long.
  static readonly night = 720;
  private static readonly free: Asked = { price: ActPrice.none, opens: [] };
  // What a way asks before it is gone by, and what that costs; none where nothing the company knows would open it.
  private asked(way: WayInfo, had: Tree): Asked | undefined {
    if (way.status !== 'blocked' && way.status !== 'needs') { return ActWays.free; }
    const { bar, worked, hour, needs, said } = this.bar(way);
    if (worked) { return this.worked(worked, way, had); }
    // Open of itself when the hour comes round.
    if (hour) { return { price: ActPrice.minutes(ActWays.night), opens: [] }; }
    const source = this.source(needs, had, said);
    if (source) { return { price: had.get(source.at)!.price, opens: [source] }; }
    this.shut.push({ from: way.from, to: way.to, ...bar ? { bar } : {}, ...needs.length ? { needs } : {} });
    return undefined;
  }
  private bar(way: WayInfo): Bar {
    const key = ActWays.key(way.from, way.to), was = this.bars.get(key);
    if (was) { return was; }
    const bar = this.barred(way);
    this.bars.set(key, bar);
    return bar;
  }
  private barred(way: WayInfo): Bar {
    const { campaign: c } = this, party = c.playerActor ?? 'party', bar = WayBars.at(c, way.from, way.to);
    const own = bar ? WayBars.opening(c, party, bar) : undefined, far = bar ? WayBars.gear(c, party, bar) : undefined;
    if (bar && own?.able) { return { bar, worked: { at: own.at ?? way.from, thing: bar }, needs: [] }; }
    // What stands elsewhere and opens it, and what that asks, are known once the company has been where it stands.
    const gear = far && VisitedPlaces.of(c, party).has(far.at) ? far : undefined;
    if (gear?.able) { return { worked: { at: gear.at, thing: gear.gear }, needs: [] }; }
    if (WayBars.hour(c, way.passage)) { return { hour: true, needs: [] }; }
    const asked = AimMeans.needs(c, way.passage);
    return { ...bar ? { bar } : {}, needs: [...own?.needs ?? gear?.needs ?? [], ...asked],
      said: asked.length > 0 && this.known.stood(way.from) };
  }
  private worked(opener: ActOpener, way: WayInfo, had: Tree): Asked | undefined {
    if (opener.at === way.from) { return { price: ActPrice.minutes(10), opens: [opener] }; }
    const reach = had.get(opener.at);
    return reach && { price: reach.price, opens: [...reach.opens, opener] };
  }
  // The nearest place where a thing of these kinds is to be had, as far as the company knows: lying where it saw it, or
  // sold, where it has stood and seen what is kept there, for what it has in its purse. A shop known by its sign alone
  // has told nobody what it sells (DR-707), but where a way's foot says so (said).
  source(kinds: readonly string[], had = this.tree, said = false): ActOpener | undefined {
    const known = kinds.length ? this.sources(kinds, said).filter(s => had.has(s.at)) : [];
    return ActPrice.least(known, s => had.get(s.at)!.price);
  }
  private sources(kinds: readonly string[], said: boolean): readonly ActOpener[] {
    const key = `${kinds.join()}|${said}`, was = this.had.get(key);
    if (was) { return was; }
    const c = this.campaign, party = c.playerActor ?? 'party', purse = Knowing.coin(c, party) ?? 0;
    const lying = WayFinds.of(c, party, kinds).flatMap(({ item, teller }): ActOpener[] => {
      const at = teller ? undefined : CompanyRecall.where(c, item);
      return at ? [{ at, thing: item }] : [];
    });
    const sold = Means.sources(c, [...kinds]).filter(s => s.at && (said || this.known.stood(s.at))
      && CompanySenses.asks(c, s) <= purse)
      .map((s): ActOpener => ({ at: s.at!, thing: s.kind, seller: s.seller }));
    this.had.set(key, [...lying, ...sold]);
    return [...lying, ...sold];
  }
}
