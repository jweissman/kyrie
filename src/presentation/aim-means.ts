import type { CampaignView } from '../campaign-view';
import { type Entity, type Objective, EntityIndex, Spatial } from 'kyr-lang';
import { KnownWays } from './known-ways';
import { VisitedPlaces } from './visited-places';
import { Means, type Lead } from './means';
import type { AimLead } from './aim-lead';
import type { Stand } from './stand';
import { Shut } from './shut';
import { Waits } from './waits';
import { CompanyRecall } from './company-recall';
import { Knowing } from './knowing';
import { Undertakings } from './undertakings';
import type { FrameRows } from './player-frame';
import type { Screen } from './screen-types';
import { AimLeading } from './aim-lead';
import { Processes } from '../process';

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
    const seller = this.sources(campaign, def, named)[0]?.seller;
    return seller ? { aim: def.id, source: 'means', next: [seller] } : undefined;
  }
  // The kinds of thing that seller sells that would open the way: what is bought of them for it (Glance's kit).
  static kinds(campaign: CampaignView, def: Objective, named: ReadonlySet<string>): Set<string> {
    const from = this.sources(campaign, def, named), seller = from[0]?.seller;
    return new Set(from.filter(s => s.seller === seller).map(s => s.kind));
  }
  // The buys offered here of what would open the aim's way, while whoever sells it is the aim's step (the lead's
  // means): each by its choice (Affordances' means, inside the talk with them, so that the talk is led for it). At
  // Streamvillage's store, for Cloudtower's broken stair, Cedric's talk had been gold and the torch bought (OR-8980).
  static kit(campaign: CampaignView, screen: Screen, rows: FrameRows, args: Map<string, string[]>):
    { kit?: Set<string> } {
    const def = Undertakings.followed(campaign);
    if (!def || AimLeading.at(campaign, screen)?.source !== 'means') { return {}; }
    const kinds = this.kinds(campaign, def, Processes.of(campaign, def).about);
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
    const here = Knowing.here(campaign) ?? '';
    return Means.sources(campaign, needs).filter(s => s.at)
      .map(s => ({ s, way: s.at === here ? 0
        : KnownWays.way(campaign, here, id => id === s.at, { roam: true })?.minutes }))
      .filter(x => x.way !== undefined).toSorted((a, b) => a.way! - b.way!).map(x => x.s);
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
      const open = Shut.opens(campaign, here, ways);
      if (open) {
        return open.before === here ? { aim: def.id, source: 'barred', next: [open.bar] }
          : { aim: def.id, source: 'toward', next: [open.before] };
      }
    }
    return undefined;
  }
  // The acts here that open the aim's shut place (see unshut): the telling of where the thing is, and what that
  // waits on, a step or two back (Waits.acts), as the rows offer them.
  static opening(campaign: CampaignView, here: string, def: Objective, named: ReadonlySet<string>): Set<string> {
    if (!Shut.told(campaign)) { return new Set(); }
    for (const id of named) {
      const place = CompanyRecall.where(campaign, id);
      const telling = place && this.shutFrom(campaign, here, place)?.found?.telling;
      const op = telling && campaign.module.actions.find(o => o.id === telling);
      if (op) { return new Set(Waits.acts(campaign, op)); }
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
  private static needs(campaign: CampaignView, passage: string): string[] {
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
