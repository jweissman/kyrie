import type { CampaignView } from '../campaign-view';
import { Knowing } from './knowing';
import { type Entity, ModuleWriter, EntityIndex, Spatial, WorldMemo }
  from 'kyr-lang';
import { Itineraries } from './itinerary';
import { AimActing } from './aim-acting';
import { AimAdvances } from './aim-advances';
import { AimChain } from './aim-chain';
import { AimMeans } from './aim-means';
import type { FrameRows } from './player-frame';
import { Undertakings } from './undertakings';
import { PlayerRevision } from './player-revision';
import type { Screen } from './screen-types';
import { AimLeading } from './aim-lead';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { CampaignReading } from './campaign-reading';
import { KnownWays } from './known-ways';
import { Acts, Processes } from '../process';

// The aim followed is a destination, leads and a route (review-mitigations U1; the lead's ruling, 13 November, PL-13):
// a place it names, been to already, is the aim's only while something there would now bring about what it waits on,
// with what the company has; and an act that tells where what it waits on is to be had, or where a place it names
// lies, is a lead, and its next step. On Gothgiba's waterside the gold had gone back to the fevered child's bailey,
// where nothing could be done without herbs, beside "Ask Harbek where willow grows".
export class AimLeads {
  // What brings the aim followed about here (see AimAdvances), and its leads: worked out once for the frame's rows, the
  // attention and the glance both asking (OR-13452).
  static advances(campaign: CampaignView, rows: FrameRows): ReadonlySet<string> {
    return PlayerRevision.of(campaign).keyed('aim advanced', [rows], () => new Set([...AimAdvances.of(campaign, rows),
      ...this.of(campaign, rows), ...this.opening(campaign, rows)]));
  }
  // The schemas whose rows advances could find (OR-5412): AimAdvances'; what teaches something, where the aim's
  // places lie where something known leads (of); and what opens the aim's place (opening).
  static schemas(campaign: CampaignView): Set<string> {
    const def = Undertakings.followed(campaign), here = Knowing.here(campaign);
    if (!def) { return new Set(); }
    const out = AimAdvances.schemas(campaign, def);
    if (Processes.of(campaign, def).leads.length) {
      for (const s of Acts.teaching(campaign.module)) { out.add(s); }
    }
    if (here) { for (const s of this.opens(campaign, here, def)) { out.add(s); } }
    return out;
  }
  // What opens the aim's place (AimMeans.opening), kept for the reading of the campaign (CampaignReading.derived: its
  // world and log), the aim and where the company is, so
  // that the attention's families and its reading of the rows ask it once (OR-5412).
  private static opens(campaign: CampaignView, here: string,
    def: NonNullable<ReturnType<typeof Undertakings.followed>>):
    Set<string> {
    return CampaignReading.derived(campaign, 'aim opened', [def, here],
      () => AimMeans.opening(campaign, here, def, Processes.of(campaign, def).about));
  }
  // The acts that open the aim's place where it is shut to the company (AimMeans.opening: OR-172).
  private static opening(campaign: CampaignView, rows: FrameRows): string[] {
    const def = Undertakings.followed(campaign), here = Knowing.here(campaign);
    if (!def || !here) { return []; }
    const acts = this.opens(campaign, here, def);
    return rows.filter(r => acts.has(r.action.schema ?? r.action.id)).map(r => r.choice.id);
  }
  // The acts that tell where a place the aim names lies, or where what it waits on someone keeping (the herbs or
  // willow bark the child's mother wants) grows to be gathered: their facts lead there (leadsTo), not yet known.
  static of(campaign: CampaignView, rows: FrameRows): Set<string> {
    const def = Undertakings.followed(campaign), facts = new Set(def ? Processes.of(campaign, def).leads : []);
    if (!facts.size) { return new Set(); }
    return new Set(rows.filter(r => (r.action.success ?? []).some(c => c.kind === 'assert' && c.call.name === 'knows'
      && facts.has(c.call.args[1] ?? ''))).map(r => r.choice.id));
  }
  // The places the aim followed names, been to, where nothing would now bring it about: nothing new there for now
  // (drawn as idle places are, and never the aim's way).
  // Nor, from inside an enclosed place, one outside it: that is the way out toward the aim (see AimRoute.outward).
  static spent(campaign: CampaignView, screen: Screen, named: ReadonlySet<string>): Set<string> {
    const been = new Set(screen.map.filter(p => p.visited).map(p => p.id)), here = screen.place.id;
    // Only a place already left can be spent. No route or gate is needed to clear an unseen destination.
    // Nor where someone it names waits for something else first (waiting).
    const visited = [...new Set([...named, ...this.waiting(campaign, named)])]
      .filter(id => id !== here && been.has(id));
    if (!visited.length) { return new Set(); }
    // Never the place the aim's author says it is gone to by, while that is still to be taken: the rat-runs, been to
    // for the rats, are the way down to the old drain, and from the corn-merchant's nothing had been gold (the first
    // quarter hour's census, 19 November).
    // Only while what it is toward is not yet come to: gone by it to the inn's garden and off to the shrine, the inn
    // is spent (stones-return).
    const def = Undertakings.followed(campaign), to = def && Processes.of(campaign, def).target?.actionAt;
    // Nor the place a site the aim names a room of is gone into by, from outside it (AimLeading.mouth): the stair under
    // the fallen stones, been down, toward the embalmers' room below it.
    const stand = AimLeading.stand(campaign, screen), mouth = AimLeading.mouth(campaign, stand, named);
    const by = new Set(to && been.has(to) ? [] : AimLeading.route(campaign, stand)?.next ?? []);
    if (mouth) { by.add(mouth); }
    const inside = Itineraries.enclosed(campaign, here);
    const gates = this.gates(campaign);
    return new Set(visited.filter(id => !by.has(id) && !gates(id)
      && !(inside && !Itineraries.enclosed(campaign, id)) && !this.there(campaign, id)));
  }
  // Nor a place it names whose way into the site of a place the aim is to come to is open to the company now, and not
  // yet taken: Cloudtower's foot, once the iron spikes are had for its broken stair, is the way up to the ring-room
  // again, never spent (OR-8980: back in Streamvillage with them, nothing led there).
  private static gates(campaign: CampaignView): (id: string) => boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, recall = CompanyRecall.of(campaign);
    const sites = new Set(Undertakings.waits(campaign).reached.flatMap(p => this.site(byId, p) ?? []));
    if (!sites.size) { return this.never; }
    return this.gate.bind(this, { byId, recall, sites, graph: KnownWays.graph(campaign) });
  }
  private static never(this: void): boolean { return false; }
  private static gate(at: { byId: Map<string, Entity>; recall: CompanyRecall; sites: Set<string>;
    graph: ReturnType<typeof KnownWays.graph> }, id: string): boolean {
    return (at.graph.get(id) ?? []).some(w => w.status === 'open' && !at.recall.been(w.to)
      && at.sites.has(this.site(at.byId, w.to) ?? ''));
  }
  // Whether what the aim followed waits on is known to lie within the site the company is in, or at the door of: it
  // names someone or something there, or a place in it, or what it waits on is hidden or to be learned there, or a lead
  // the company holds says where in it (the lead's ruling, 13 November, PL-23). Not so, the site's unseen rooms are
  // exploration, never the aim's: the debt's gold had walked the hobs' hold room by room into an empty spy-crack. Away
  // from any site there is nothing to hold back.
  // Where the aim's lead was found further in (hidden, taught, come to, or what bars the way there: US-07's AimLead),
  // it is.
  static within(campaign: CampaignView, screen: Screen, named: ReadonlySet<string>): boolean {
    if (['hidden', 'taught', 'beyond', 'barred'].includes(AimLeading.at(campaign, screen)?.source ?? '')) { return true; }
    const byId = EntityIndex.of(campaign.module.entities).byId, w = campaign.world, here = screen.place.id;
    const sites = new Set([here, ...screen.exits.map(e => e.destination.id)]
      .flatMap(id => this.site(byId, id) ?? []));
    if (!sites.size) { return true; }
    // What the aim's words say it lies in, for what the company has never seen ("the old writing in {hold}").
    const def = Undertakings.followed(campaign);
    const said = def ? Processes.of(campaign, def).words.places : [];
    const actor = campaign.playerActor ?? 'party', at = { campaign, byId, sites, here, said };
    const told = w.relates('leadsTo') ? w.related('leadsTo')
      .filter(l => w.test(ModuleWriter.call('knows', actor, l.args[0]!))).map(l => l.args[1]!) : [];
    return [...[...named].filter(id => id !== actor), ...Undertakings.waits(campaign).searched,
      ...AimAdvances.taughtAt(campaign), ...told]
      .some(id => this.inside(id, at));
  }
  private static site(byId: Map<string, Entity>, id: string): string | undefined {
    return Spatial.ancestry(byId, id).find(e => e.space?.kind === 'site')?.id;
  }
  // Somewhere in one of those sites, or whoever or whatever stands in it, but not the site itself nor where the
  // company stands.
  private static inside(id: string, at: { campaign: CampaignView; byId: Map<string, Entity>; sites: Set<string>;
    here: string; said: readonly string[] }): boolean {
    // Where the company knows them to be, or what they are inside; never seen, where the aim's words say; never where
    // they stand unseen (OR-881).
    const w = at.campaign.world, holder = w.relates('inside') ? w.one('inside', id) : undefined;
    const place = CompanyRecall.where(at.campaign, id) ?? (holder && CompanyRecall.where(at.campaign, holder));
    if (!place) { return !at.byId.get(id)?.space && !at.sites.has(id) && at.said.some(p => this.in(at, p)); }
    return !at.sites.has(id) && place !== at.here && this.in(at, place);
  }
  private static in(at: { byId: Map<string, Entity>; sites: Set<string> }, place: string): boolean {
    return Spatial.ancestry(at.byId, place).some(e => at.sites.has(e.id));
  }
  // Where what the aim waits on someone keeping is sold, while the company has none of it: whoever sells it there
  // (the herbs on Falkor's shelves at Newmeet, a door off the market-place where the fevered child's mother stood:
  // after she was asked, nothing was gold, M21's PL-28). Only a kind they want.
  static sellers(campaign: CampaignView, def: NonNullable<ReturnType<typeof Undertakings.followed>>): string[] {
    return [...new Set(this.shelf(campaign, def).flatMap(s => [s.by, s.at].flatMap(x => x ?? [])))];
  }
  // Each such thing for sale, who sells it and the shop: which of them the coin there is would buy, SupplySought.
  static shelf(campaign: CampaignView, def: NonNullable<ReturnType<typeof Undertakings.followed>>):
    { thing: string; by?: string; at: string }[] {
    const { sold } = Processes.of(campaign, def).waitsOn.supply;
    if (!sold.length) { return []; }
    // Those in the town the company is in, where there are any: Windscar's had been led as well as Newmeet's own.
    // Only what the company knows to be for sale: seen, or in a shop of a town it has been in (CompanyRecall.shop:
    // OR-881). The sellers, and the shop each thing lies in for sale.
    const byId = EntityIndex.of(campaign.module.entities).byId, town = this.town(byId, Knowing.here(campaign) ?? '');
    const shelf = sold.flatMap(({ thing, by }) => {
      const at = CompanyRecall.shop(campaign, thing) ?? (by && CompanyRecall.shop(campaign, by));
      return at ? [{ thing, at, ...by ? { by } : {} }] : [];
    });
    const near = shelf.filter(s => town && this.town(byId, s.at) === town);
    return near.length ? near : shelf;
  }
  private static town(byId: Map<string, Entity>, place: string): string | undefined {
    return Spatial.ancestry(byId, place).find(e => e.space?.kind === 'settlement')?.id;
  }
  // Whether anything the company could do at a place, were it standing there as it is now, would bring about what
  // the aim followed waits on (see AimAdvances): its acts there grounded on the world with the company moved.
  // Only the kinds of act that could: those that change a relation the aim waits on, or end in a fight or a find.
  // Worked out once for each world (a world is never changed, only replaced), as the glance is drawn again and again;
  // what it read noted again wherever it is used again (WorldMemo).
  private static readonly answered = new WorldMemo<boolean>();
  // Where someone the aim names stands, still able: the rats' run the company fled back up from is still the aim's.
  // Where the company last saw them (OR-881).
  static occupied(campaign: CampaignView, named: ReadonlySet<string>): Set<string> {
    const w = campaign.world;
    return new Set([...named].filter(id => w.test(ModuleWriter.call('able', id)))
      .flatMap(id => CompanyRecall.where(campaign, id) ?? []));
  }
  // Where someone the aim names, who could further it, has nothing for it as things are, and is still where the company
  // last saw them: the Rememberer at the giants' hearth, until she is brought the salt. The hall beside her had led in
  // to her, and she back out (OR-12073). One gone unseen is still sought where they were, and one whom nothing is asked
  // of (an aim to find them) is come to all the same.
  static waiting(campaign: CampaignView, named: Iterable<string>): Set<string> {
    const def = Undertakings.followed(campaign);
    const seen = [...CompanySenses.standing(campaign, named)].flatMap(([at, ids]) =>
      ids.filter(id => CompanyRecall.where(campaign, id) === at).map(id => [id, at] as const));
    if (!def || !seen.length) { return new Set(); }
    const acts = new Set(Processes.of(campaign, def).steps.map(s => s.act));
    const could = new Set(campaign.module.actions.flatMap(a => a.speaker && acts.has(a.id) ? [a.speaker] : []));
    return new Set(seen.flatMap(([id, at]) => could.has(id) && !this.there(campaign, at) ? [at] : []));
  }
  static there(campaign: CampaignView, place: string): boolean {
    const key = `${Undertakings.followed(campaign)?.id ?? ''}|${place}`;
    return this.answered.of(campaign.world, key, () => this.reckoned(campaign, place));
  }
  private static reckoned(campaign: CampaignView, place: string): boolean {
    const here = Knowing.here(campaign), def = Undertakings.followed(campaign);
    if (!here || here === place || !def) { return true; }
    // What it wants kept is bought or gathered there too, once there is the coin or the way (OR-12552).
    const { mightBy, waitsOn: { supply } } = Processes.of(campaign, def);
    const might = new Set([...mightBy, ...AimChain.schemas(PlayerRevision.of(campaign), def),
      ...supply.sold.length ? ['buy_item'] : [], ...supply.grown.length ? ['gather'] : []]);
    // Never one done there already that the page there would lead no more (GlanceReading.done): the sergeant asked once
    // to let them up on Wrayford's leads, and sent them down again, his locked door had been gone back to after each
    // thing done in the town, and the page beside it led nothing (OR-13191).
    const recall = CompanyRecall.of(campaign), rows = Acts.at(campaign, place, might)
      .filter(a => !recall.did(place, a.id) || AimActing.stands(campaign, recall, place, a))
      .map(action => ({ action, choice: { id: action.id } }));
    return AimAdvances.of(campaign, rows).size > 0;
  }
}
