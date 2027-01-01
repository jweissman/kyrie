import type { CampaignView } from '../campaign-view';
import { type Entity, type Objective, EntityIndex, ItemNames, Spatial } from 'kyr-lang';
import { KnownWays } from './known-ways';
import { VisitedPlaces } from './visited-places';
import { Means, type Lead } from './means';
import type { AimLead } from './aim-lead';
import type { Stand } from './stand';
import { Shut } from './shut';
import { SiteRest } from './site-rest';
import { Carriers } from './carriers';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { Knowing } from './knowing';
import { Undertakings } from './undertakings';
import { Words } from './words';
import { type FrameRows, PlayerFrame } from './player-frame';
import type { Screen } from './screen-types';
import { AimLeading } from './aim-lead';
import { AimWaits } from './aim-waits';
import { Acts, Processes } from '../process';

// What the aim followed waits on lies in a site the company has come to and found shut to it: every way in it knows
// asks for something it has not got (a climb, without climbing or a rope; a portcullis to heave, without the brawn),
// and nothing open goes further in. Then the step is whoever sells what would open a way, where the company knows of
// them (OPR-01: a1's debt, a lone mage at Ironkeep, one steel coin found under the gate and the portcullis too heavy;
// the breach in the curtain wall wanted climbing or a rope, Mik sells a coil of rope at the salt-house the debt began
// in, and nothing had led anywhere: the gold walker went out into the open fields and back, gate to mouth and back, for
// sixty acts). Never a seller the company does not know of (the knowledge boundary, AR-21): one seen, or keeping a shop
// in a town it has been in (CompanyRecall.shop, OR-881: Streamvillage's iron spikes, its shop passed by and not
// entered, for Cloudtower's broken stair a hex off, OR-8980); and not while a way it knows and can take goes on in.
export class AimMeans {
  static lead(campaign: CampaignView, def: Objective, named: ReadonlySet<string>): AimLead | undefined {
    const seller = this.sold(campaign, def, named)?.seller;
    return seller ? { aim: def.id, source: 'means', next: [seller] } : undefined;
  }
  // The first of those sources the company has the coin for, else the first.
  private static sold(campaign: CampaignView, def: Objective, named: ReadonlySet<string>): Lead['from'][number] | undefined {
    const from = this.sources(campaign, def, named), purse = this.purse(campaign);
    return from.find(s => CompanySenses.asks(campaign, s) <= purse) ?? from[0];
  }
  private static purse(campaign: CampaignView): number {
    return Knowing.coin(campaign, campaign.playerActor ?? 'party') ?? 0;
  }
  // What the way in wants said, and its price, once the company has seen the price and has not the coin (OR-12180: led
  // out of the store and in again with an empty purse, and in the store told that what the aim waits on is still to be
  // found). Till then the way to the seller is the step, for the price is learned there.
  static dear(campaign: CampaignView, lead: AimLead): string | undefined {
    const def = lead.source === 'means' && !lead.kinds ? Undertakings.followed(campaign) : undefined;
    const sold = def && this.sold(campaign, def, Processes.of(campaign, def).about);
    const price = sold && CompanySenses.priced(campaign, sold);
    if (!sold || sold.seller !== lead.next[0] || !price || price <= this.purse(campaign)) { return undefined; }
    const name = EntityIndex.of(campaign.module.entities).byId.get(sold.seller)?.name ?? sold.seller;
    const kind = ItemNames.called(Means.item(campaign.catalog, sold.kind) ?? sold.kind);
    return `The way in wants ${kind}, which ${Words.seller(name)} sells at ${price} coin: more than the company has.`;
  }
  // The kinds of thing that seller sells that would open the way: what is bought of them for it (Glance's kit).
  static kinds(campaign: CampaignView, def: Objective, named: ReadonlySet<string>): Set<string> {
    const from = this.sources(campaign, def, named), seller = this.sold(campaign, def, named)?.seller;
    return new Set(from.filter(s => s.seller === seller).map(s => s.kind));
  }
  // The buys offered here of what would open the aim's way, while whoever sells it is the aim's step (the lead's
  // means): each by its choice (Affordances' means, inside the talk with them, so that the talk is led for it). At
  // Streamvillage's store, for Cloudtower's broken stair, Cedric's talk had been gold and the torch bought (OR-8980).
  static kit(campaign: CampaignView, screen: Screen, rows: FrameRows, args: Map<string, string[]>):
    { kit?: Set<string> } {
    const def = Undertakings.followed(campaign), lead = AimLeading.at(campaign, screen);
    if (!def || lead?.source !== 'means') { return {}; }
    const kinds = lead.kinds ? new Set(lead.kinds) : this.kinds(campaign, def, Processes.of(campaign, def).about);
    const kit = new Set(rows.filter(r => (r.action.schema ?? r.action.id) === 'buy_item'
      && kinds.has(Knowing.kind(campaign, args.get(r.choice.id)?.[0] ?? '') ?? '')).map(r => r.choice.id));
    return kit.size ? { kit } : {};
  }
  // Each seller and kind that would open a way in, the nearest seller first.
  private static sources(campaign: CampaignView, def: Objective, named: ReadonlySet<string>): Lead['from'] {
    const byId = EntityIndex.of(campaign.module.entities).byId, actor = campaign.playerActor ?? 'party';
    const been = VisitedPlaces.of(campaign, actor), graph = KnownWays.graph(campaign);
    // The places of the site the aim names that the company has stood in, and the site.
    const site = [...named].flatMap(id => this.sites(byId, graph, id)).at(0);
    const stood = [...been].filter(p => named.has(p) || this.siteOf(byId, p) === site);
    if (!site || !stood.length) { return []; }
    const at = { byId, site, been };
    if (stood.some(p => KnownWays.way(campaign, p, id => this.untried(at, id), { able: true }))) { return []; }
    const needs = [...new Set(stood.flatMap(p => (graph.get(p) ?? [])
      .filter(w => w.status === 'needs' && this.untried(at, w.to)).flatMap(w => this.needs(campaign, w.passage))))];
    // By the ways it knows, across the open country it has crossed as a journey crosses it (from Cloudtower's foot, out
    // on the fells, the way back to Streamvillage).
    return this.nearest(campaign, Means.sources(campaign, needs));
  }
  // Whoever was last seen here and has gone from here since comes after the rest (Robin, off the green to the taproom
  // of an evening, the shop by it selling the same): the step still, so that the page leads off nowhere and back.
  private static nearest(campaign: CampaignView, from: Lead['from']): Lead['from'] {
    const here = Knowing.here(campaign) ?? '';
    const about = CompanySenses.standing(campaign, from.map(s => s.seller)).get(here) ?? [];
    return from.filter(s => s.at).map(s => ({ s, way: s.at === here ? about.includes(s.seller) ? 0 : Infinity
      : KnownWays.way(campaign, here, id => id === s.at, { roam: true })?.minutes }))
      .filter(x => x.way !== undefined).toSorted((a, b) => a.way === b.way ? 0 : a.way! - b.way!).map(x => x.s);
  }
  // The aim's step where all that is left of it is a thing barring its way, stood before, that the company has nothing
  // for: whoever tells where what it wants is, or that thing where it lies; else whoever the company knows sells a
  // kind it wants, one it carries none of and has the coin for. So at the bar, and so from wherever the aim's step is
  // the way back to it (there: the lead as it is at a place): the page had said that the gap wanted a shovel and that
  // Nan sells one, and led to neither (OR-11549, OR-11723).
  static opener(campaign: CampaignView, stand: Stand, lead: AimLead, there: (at: Stand) => AimLead): AimLead {
    if (!Shut.barring(campaign)) { return lead; }
    const again = SiteRest.reopened({ campaign }, stand.here, lead, this.goal(campaign));
    if (again) { return { aim: lead.aim, source: 'toward', next: [again] }; }
    const bar = this.barred(campaign, stand, lead, there), short = bar && Shut.short(campaign, bar), f = short?.found;
    if (!bar || !short || this.undone(campaign, bar)) { return lead; }
    if (f) { return { aim: lead.aim, source: 'means', next: [f.waits ?? f.teller ?? f.item] }; }
    const carried = Carriers.kinds(campaign), purse = this.purse(campaign);
    const [sold] = this.nearest(campaign, Means.sources(campaign, short.needs).filter(s => !carried.has(s.kind)
      && CompanySenses.asks(campaign, s) <= purse));
    // Nobody known sells it for the coin there is: what shuts the way on is said all the same, from every room of its
    // site (OR-12554), and from outside it (AimBarred.unsold).
    return sold ? { aim: lead.aim, source: 'means', next: [sold.seller], kinds: [sold.kind], bar }
      : bar.at !== stand.here && !bar.round ? { ...lead, bar } : lead;
  }
  // The place itself the aim goes to: never one where somebody is wanted, or a day waited for.
  private static goal(campaign: CampaignView): string | undefined {
    const def = Undertakings.followed(campaign);
    return def && !AimWaits.dated(campaign, def) ? Processes.of(campaign, def).target?.actionAt : undefined;
  }
  // Whether a bar the company stands at has had all done to it that can be, and is one it has nothing to open.
  static spent(campaign: CampaignView, bar: { thing: string; at: string }): boolean {
    return !Shut.workable(campaign, bar.at, bar.thing) && !this.undone(campaign, bar);
  }
  // Whether something the company could do to a bar it stands at has not been done there: that first, the door pushed
  // at and listened at before a crowbar is gone for (Porthalen's press, in a mage's first quarter hour).
  private static undone(campaign: CampaignView, bar: { thing: string; at: string }): boolean {
    const recall = CompanyRecall.of(campaign);
    return Knowing.here(campaign) === bar.at && PlayerFrame.of(campaign).rows.some(({ action, choice }) =>
      Object.entries(action.bindings ?? {}).some(([k, v]) => k !== 'actor' && v === bar.thing)
      && !recall.did(bar.at, choice.id));
  }
  // What bars the aim's way, and where: here; on the known way to the place its step is in; or on from that place, been
  // in before, by the step it would have there (there), read once: from the town Goldford's strongroom is two steps on;
  // or, of a place no way is known to, on from inside its site (SiteRest.entered), as it would be read there.
  private static barred(campaign: CampaignView, stand: Stand, lead: AimLead, there?: (at: Stand) => AimLead):
    { thing: string; at: string; round?: true } | undefined {
    if (lead.source === 'barred') { return { thing: lead.next[0]!, at: stand.here }; }
    // Here, or toward the site it names whole, with nothing else of that left to see: what shuts the way on to the rest
    // of it, stood before (OR-12181).
    const stuck = SiteRest.stuck({ campaign }, stand.here, lead, this.goal(campaign));
    if (stuck) { return stuck; }
    const to = lead.source === 'means' ? undefined
      : lead.next.map(id => CompanyRecall.where(campaign, id) ?? id).find(id => id !== stand.here);
    const bar = to && Shut.passed(campaign, stand.here, this.ways(campaign, stand.here, to));
    if (!to || bar || !there) { return bar || undefined; }
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party').has(to);
    const from = been ? to : SiteRest.entered({ campaign }, stand.here, lead.next);
    if (!from) { return undefined; }
    const then = KnownWays.stand(campaign, from);
    return this.barred(campaign, then, there(then), been ? undefined : there);
  }
  // The aim's place shut to the company (Shut) and a thing it wants to be had in the world: whoever tells where it is,
  // or the thing where it lies, is the step (OR-172: Orla Pennick, who knows where the old press key hangs, once the
  // cellar's rats are seen to; the need had named only a crowbar's seller).
  static unshut(campaign: CampaignView, stand: Stand, def: Objective, named: ReadonlySet<string>): AimLead | undefined {
    // Where the company knows what it names to be (OR-881).
    for (const id of named) {
      const place = CompanyRecall.where(campaign, id), here = stand.here;
      if (!place || place === here || !Shut.barring(campaign)) { continue; }
      const ways = this.ways(campaign, here, place), found = Shut.of(campaign, here, ways)?.found;
      if (found) { return { aim: def.id, source: 'means', next: [found.waits ?? found.teller ?? found.item] }; }
      // What opens it in hand: to the place before what bars the way, and there, what bars it.
      const open = ways.able ? undefined : Shut.lead(campaign, def.id, [here, ...ways.legs]);
      if (open) { return open; }
    }
    return undefined;
  }
  // The acts here that open the aim's shut place (see unshut): the telling of where the thing is, and what that
  // waits on, a step or two back (Acts.before), as the rows offer them.
  static opening(campaign: CampaignView, here: string, def: Objective, named: ReadonlySet<string>): Set<string> {
    if (!Shut.told(campaign)) { return new Set(); }
    for (const id of named) {
      const place = CompanyRecall.where(campaign, id);
      const telling = place && this.shutFrom(campaign, here, place)?.found?.telling;
      const op = telling && campaign.module.actions.find(o => o.id === telling);
      if (op) { return new Set(Acts.before(campaign, op)); }
    }
    return new Set();
  }
  // Whether a place is shut to the company from another (Shut), by the ways it knows.
  static shutFrom(campaign: CampaignView, from: string, to: string): ReturnType<typeof Shut.of> {
    return from === to || !Shut.barring(campaign) ? undefined : Shut.of(campaign, from, this.ways(campaign, from, to));
  }
  private static ways(campaign: CampaignView, from: string, to: string): { able: boolean; legs: string[] } {
    const able = !!KnownWays.way(campaign, from, id => id === to, { able: true });
    const legs = able ? []
      : KnownWays.way(campaign, from, id => id === to, { barred: true })?.legs.map(l => l.to) ?? [];
    return { able, legs };
  }
  // A room of the site not yet been in.
  private static untried(at: { byId: Map<string, Entity>; site: string; been: Set<string> }, id: string): boolean {
    return this.siteOf(at.byId, id) === at.site && !at.been.has(id);
  }
  // What a way asks for, by kind.
  static needs(campaign: CampaignView, passage: string): string[] {
    return campaign.world.related('needs').filter(r => r.args[0] === passage).map(r => r.args[1]!);
  }
  // The site a place is in, or the one its ways go into (a site's mouth, outside it: Ironkeep's gate-front).
  private static sites(byId: Map<string, Entity>, graph: ReturnType<typeof KnownWays.graph>, id: string): string[] {
    const own = this.siteOf(byId, id);
    return own ? [own] : (graph.get(id) ?? []).flatMap(w => this.siteOf(byId, w.to) ?? []);
  }
  private static siteOf(byId: Map<string, Entity>, id: string): string | undefined {
    return Spatial.ancestry(byId, id).find(e => e.space?.kind === 'site')?.id;
  }
}
