import { Counted } from '../counted';
import type { CampaignView } from '../campaign-view';
import { type Objective, EntityIndex, ModuleWriter, Spatial } from 'kyr-lang';
import { PlayerRevision } from './player-revision';
import type { Screen } from './screen-types';
import { Promotion, type Candidate } from './promotion';
import type { Continuance } from './aim-answer';
import type { Promoted } from './glance-types';
import { AimLeading, type AimLead } from './aim-lead';
import type { Stand } from './stand';
import { Unread } from './unread';
import { Shut } from './shut';
import { AimMeans } from './aim-means'; import { KeptOff } from './kept-off';
import { KnownWays } from './known-ways'; import { Knowing } from './knowing';
import { LightSought } from './light-sought';
import { Guarded } from './guarded';
import { AimGrown } from './aim-grown'; import { CompanyLodging } from './company-lodging';
import { Outmatched } from './outmatched';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { Undertakings } from './undertakings';
import { CompanyRecall } from './company-recall';
import { AimWaits } from './aim-waits'; import { CompanySenses } from './company-senses';
import { VisitedPlaces } from './visited-places';
import { Itineraries } from './itinerary';
import { SupplySought } from './supply-sought'; import { WaysRound } from './ways-round';
import { AimDemand } from './aim-demand'; import { AimHurt } from './aim-hurt';
import { AimStand, type Standing } from './aim-stand'; import { WaysOfAim } from './ways-of-aim';
import { Processes } from '../process'; import { FictionalTime } from '../time';

type Waited = NonNullable<NonNullable<CampaignView['following']>['waited']>[string];
// An aim set aside, from anywhere, while its way is barred by a keeper the company has met there and reckons beyond
// it, and no help is to be had (the coordinator's call, 24 November, on OR-411 with OR-412): its ways lead no more,
// the notice or the next true lead takes over, and the need says why it waits. It is not lost: once the company is
// strong enough (someone joins, a level is gained) the keeper is no longer beyond it, and the aim leads again. Where
// help can be hired, the help leads first (Outmatched), and the aim is not set aside.
export class AimAside {
  // What bars the followed aim's way, said as a need; none where nothing does, or where help is to be had.
  static of(campaign: CampaignView, screen: { place: { id: string } }, help: boolean):
    { said: string; room: string } | undefined {
    const lead = AimLeading.at(campaign, screen), next = lead?.next[0], party = campaign.playerActor;
    const o = Undertakings.followed(campaign);
    if (help || !party || !next || !o) { return undefined; }
    // What the aim waits on to be found or learned here is not beyond the keeper (Neblalac's hall: the pillar's marks
    // to read, and the aim had been set aside for the hounds past the water-stair, nothing gold: test/gold-thread).
    if (['hidden', 'taught'].includes(lead!.source) && next === screen.place.id) { return undefined; }
    const names = Processes.of(campaign, o).about, { sites, rooms } = this.about(campaign, [next, ...names]);
    // Nor the room the company stands in: come in among its keeper unfought, the way on out of it is no way past it
    // (OR-7767: in the adit, the goblins there, the switch on the way to the pump-room's spider had been nothing gold).
    // And what bars a way on from here, the step (AimLeading's barred): the known way runs through that way alone.
    const way = lead!.source === 'barred' ? this.barred(campaign, screen, next) : this.way(campaign, screen, next);
    const met = this.met(campaign, screen, sites, way) ?? this.reached(campaign, screen, sites);
    return met ? { room: met.id,
      said: `Your aim waits: ${Guarded.said(met.name, met.keeper, Guarded.held(campaign, met.id, met.keeper))}` }
      : this.room(campaign, { rooms, here: screen.place.id }, names);
  }
  // The site the aim goes into, or whose outside it goes to (Windtower's door, the way into its guard-floor); or
  // that it names, from further off (OR-417: from Brockminster the son had been led out toward Windtower again, its
  // lookouts beyond him, and back, round and round). And the rooms it goes to that are in none.
  private static about(campaign: CampaignView, ids: readonly string[]): { sites: Set<string>; rooms: Set<string> } {
    const { byId } = EntityIndex.of(campaign.module.entities);
    const sites = new Set<string>(), rooms = new Set<string>();
    // Where the company knows them to be, never where they stand unseen (OR-881).
    for (const id of ids) {
      const to = CompanyRecall.where(campaign, id);
      const site = to && KnownWays.site(campaign, to);
      if (site) { sites.add(site); } else if (to && byId.get(to)?.space?.kind === 'room') { rooms.add(to); }
    }
    return { sites, rooms };
  }
  // Every site of the aim's: those, and that of a room it waits to be come to.
  static sites(campaign: CampaignView, next: readonly string[]): ReadonlySet<string> {
    const o = Undertakings.followed(campaign), { byId } = EntityIndex.of(campaign.module.entities);
    if (!o) { return new Set(); }
    return new Set([...this.about(campaign, [...next, ...Processes.of(campaign, o).about]).sites,
      ...Undertakings.waits(campaign).reached.flatMap(room => SiteOutsides.siteOf(byId, room) ?? [])]);
  }
  // The room it waits to be come to, wherever the company stands, its site gone into already: a keeper met in there
  // holds the aim as far off as it does at the door (OR-11106: at Joygate the round hall's stone was beyond a warrior,
  // and the aim waited; a road away the aim named Joygate alone, which another site's way in opens on too, and the gold
  // went back there, and out again, nine times in forty moves).
  private static reached(campaign: CampaignView, screen: { place: { id: string } }, read: ReadonlySet<string>):
    { id: string; name: string; keeper: string } | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    for (const room of Undertakings.waits(campaign).reached) {
      const site = SiteOutsides.siteOf(byId, room);
      if (!site || read.has(site)) { continue; }
      const met = this.met(campaign, screen, new Set([site]), this.way(campaign, screen, room));
      if (met) { return met; }
    }
    return undefined;
  }
  // The first room of those sites the company has been in, not off its way (off), its keeper beyond the company.
  private static met(campaign: CampaignView, screen: { place: { id: string } }, sites: ReadonlySet<string>,
    way: ReturnType<typeof AimAside.way>): { id: string; name: string; keeper: string } | undefined {
    const party = campaign.playerActor, byId = EntityIndex.of(campaign.module.entities).byId, w = this.world(campaign);
    for (const [e, site] of party && sites.size ? SiteOutsides.sited(campaign.module.entities, byId) : []) {
      if (!sites.has(site) || !w.test(ModuleWriter.call('been', party!, e.id)) || e.id === screen.place.id
        || (this.off(way, e.id) && SiteOutsides.siteOf(byId, way!.to) === site)) { continue; }
      const keeper = Guarded.beyond(campaign, e.id);
      if (keeper) { return { id: e.id, name: CompanySenses.label(campaign, e.id), keeper }; }
    }
    return undefined;
  }
  // Whether a room of the aim's site lies off its way: the lead's next step is in that site, where the company knows
  // it to be, by a known way from here that does not go through that room; never a step outside the site, beyond
  // which the keeper still bars all of it (Windtower's lookouts on its guard-floor). The owner's play, 3 December: in
  // the barrow, the crown's way on the portal stone's counterweight at the back-stone, the robbers' camp off the
  // forecourt beyond the company had set the whole aim aside, nothing gold for twenty acts (OR-7351). Unknown, every
  // room may be on it.
  private static off(way: { here: string; to: string; on?: string[] } | undefined, room: string): boolean {
    return !!way?.on && room !== way.to && room !== way.here && !way.on.includes(room);
  }
  // The way on from here its bar the lead's step: here, and the room beyond that way.
  private static barred(campaign: CampaignView, screen: { place: { id: string } }, bar: string):
    { here: string; to: string; on: string[] } {
    const here = screen.place.id, ways = AimLeading.stand(campaign, screen).ways;
    const on = ways.filter(w => (w.bars ?? KnownWays.bar(campaign, here, w.to)) === bar).map(w => w.to);
    return { here, to: here, on };
  }
  // Where the lead's next step is, and the rooms of the known way there from here (none known: undefined): the way the
  // gold goes, round a keeper where one goes round (OR-12176).
  private static way(campaign: CampaignView, screen: { place: { id: string } }, next: string):
    { here: string; to: string; on?: string[] } | undefined {
    const to = CompanyRecall.where(campaign, next), here = screen.place.id;
    if (!to) { return undefined; }
    const known = to === here ? [] : AimLeading.led(campaign, here, to);
    const on = to === here || known.length ? known : undefined;
    return { here, to, ...on ? { on } : {} };
  }
  // Or a room in no site that the aim goes to, where a keeper met bars it (OR-481: the weir route, the conger in the
  // gate-well under Gatesend's gatehouse beyond Ilse at 4 hp, and the sea-gate's aim had led back to the gatehouse from
  // the weir, the gate-yard and the sea-bank, round four times). Never a keeper the aim is itself about, whose fight is
  // the aim's own (the old buck rat of the nest the rats' job sends the company to clear: Outmatched, Threshold).
  // Nor of the room the company stands in, come among them unfought, as in a site (met), where the aim names somebody
  // or something in it: on s8's old stones, before the one a sealed letter was for, the page had said that the letter
  // waited on a band beside him (OR-11541). Where the aim names that room itself, the band is what is left of it.
  private static room(campaign: CampaignView, { rooms, here }: { rooms: Set<string>; here: string },
    names: ReadonlySet<string>): { said: string; room: string } | undefined {
    for (const room of rooms) {
      const keeper = room === here && !names.has(here) ? undefined : Guarded.keeper(campaign, room);
      if (keeper && !names.has(keeper)) {
        return { said: `Your aim waits: ${Guarded.at(campaign, { room, here }, Guarded.named(campaign, keeper))}`, room };
      }
    }
    return undefined;
  }
  // Where a keeper met bars the aim's way and someone could go along: them, and where they are, to lead to first (the
  // owner's call on OR-411: help to be had leads; OR-417: a mage with the hand along had been led in and out of the
  // Hall cellar past its rats, with Arlen in the taproom).
  // Whoever would go along, where the aim's fight is beyond the company (Outmatched) or a keeper met bars its way.
  // Whether the aim followed stands open to the company where it stands, as the world has it (OR-8712): the need that
  // holds it back, said, or none. Help to be had that a known way reaches leads (Outmatched); else a keeper met (of),
  // its place shut, unread or beyond the company, the first way there into a keeper beyond it, its site spent, or its
  // step across the hex with no map. Never the company's own state (dark, someone down, weary), which is what to do
  // first, not a step beyond it: the session goes back to a set-aside aim by it (Pursuit.resume), as the page's
  // frontier says it (AimContinuity).
  static stands(campaign: CampaignView, stand: Stand): string | undefined {
    const lead = AimLeading.of(campaign, stand);
    return !lead?.next[0] || this.help(campaign, stand) ? undefined : this.against(campaign, stand, lead);
  }
  // The same whatever help there is, reckoned from one place wherever the company stands; or the way on of its site
  // held (held): what an aim set aside is kept by, asked again of the company as it is (AimAgain).
  static kept(campaign: CampaignView, from: string): string | undefined {
    const stand = AimLeading.stand(campaign, { place: { id: from } }), lead = AimLeading.of(campaign, stand);
    return !lead?.next[0] ? undefined : this.against(campaign, stand, lead)
      ?? (this.held(campaign, lead) ? this.deeper(campaign, stand, lead) : undefined);
  }
  // The same, of what is at that place or past it alone: neither the want of a map, nor what is told of a place across
  // the hex, which is as true of any other place, and by which the aim goes on after all once nothing nearer leads
  // (AimBarred.far): a warrior told that what keeps Cloudtower is beyond one alone was never led there again.
  static keeps(campaign: CampaignView, from: string): boolean {
    const stand = AimLeading.stand(campaign, { place: { id: from } }), said = this.kept(campaign, from);
    return said ? said !== this.unmapped && said !== this.far(campaign, stand, AimLeading.of(campaign, stand)!)
      : this.walked(campaign, stand);
  }
  // Every way on from there been along since, so that the aim's step reads as there itself: what is left of its site
  // still lies past what the company cannot take (SiteRest.dreaded). Asked no further, a stop at the door of a
  // hold was let go once the hall inside had been looked into, its bears standing there, and from the moor the gold
  // went back in to them.
  private static walked(campaign: CampaignView, stand: Stand): boolean {
    const site = SiteOutsides.siteOf(EntityIndex.of(campaign.module.entities).byId, stand.here);
    return AimLeading.of(campaign, stand)?.source === 'here' && !!site && SiteRest.dreaded({ campaign }, stand.here, site);
  }
  // What the aim followed waits on as it is set aside, from here, and how many the company were; none where it stands
  // open. And whether one set aside waits on it still.
  static waited(campaign: CampaignView): Waited | undefined {
    const from = Knowing.here(campaign);
    return from && this.kept(campaign, from) ? { from, hands: campaign.readout.partyIds.length } : undefined;
  }
  static waits(campaign: CampaignView, id: string, was: Waited | undefined): boolean {
    return !!was && !!this.kept(Undertakings.as(campaign, id), was.from);
  }
  // Where the step of the aim followed is, from where the company stands.
  static whither(campaign: CampaignView): string | undefined {
    const here = Knowing.here(campaign), next = here && AimLeading.at(campaign, { place: { id: here } })?.next[0];
    return next ? CompanyRecall.where(campaign, next) : undefined;
  }
  private static against(campaign: CampaignView, stand: Stand, lead: AimLead): string | undefined {
    const at = { place: { id: stand.here } }, next = lead.next[0]!;
    const to = CompanyRecall.where(campaign, next), guard = this.guarded(campaign, stand, lead);
    const route = AimLeading.route(campaign, stand)?.next ?? [];
    const across = KnownWays.unmapped(campaign, stand.here, [to ?? next, ...route]);
    return this.of(campaign, at, false)?.said ?? this.shut(campaign, stand, lead) ?? AimMeans.dear(campaign, lead)
      ?? SupplySought.dear({ campaign }) ?? LightSought.dear(campaign, stand) ?? this.far(campaign, stand, lead)
      ?? this.spent(campaign, stand, lead)
      ?? (guard ? Guarded.at(campaign, { room: guard.room, here: stand.here }, guard.keeper) : undefined)
      ?? (across ? this.unmapped : undefined);
  }
  // In the site the aim followed names whole, its lead's step here (AimContinuity's within, OR-7351); or where a room
  // of it that it goes to is further in than any way known (OR-11791: the barrow's robbers beyond her and a hound past
  // them, s7's mage was told that she did not know the way to the embalmers' room, and led nowhere).
  private static within(campaign: CampaignView, stand: Stand, lead: AimLead): boolean {
    const site = SiteOutsides.siteOf(EntityIndex.of(campaign.module.entities).byId, stand.here);
    const def = Undertakings.followed(campaign), about = def && [...Processes.of(campaign, def).about];
    return lead.source === 'here' && !!site && !!about?.some(id => id === site || this.further(campaign, stand.here, id));
  }
  // Nothing here known to hold what the aim waits on, said by the site here or a way on goes into; or, the way on held
  // by dwellers the company reckons could end it, that (OR-10378: at the back-stone, the bone hounds at the stair's
  // foot, the barrow had been "still to be explored").
  // held: the way on of a site that goes in among such dwellers.
  static held(campaign: CampaignView, lead: AimLead): string | undefined {
    const on = lead.source === 'deeper' ? lead.next[0] : undefined;
    return on && Guarded.hostile(campaign, on) ? on : undefined;
  }
  private static deeper(campaign: CampaignView, stand: Stand, lead: AimLead): string {
    const byId = EntityIndex.of(campaign.module.entities).byId, on = this.held(campaign, lead);
    if (on) {
      const first = AimGrown.first(CompanyLodging.earned(campaign));
      return SiteRest.held(CompanySenses.label(campaign, on), first);
    }
    const name = [stand.here, ...stand.ways.map(w => w.to)].flatMap(id => Spatial.ancestry(byId, id))
      .find(e => e.space?.kind === 'site')?.name ?? 'this place', are = Counted.several(name) ? 'are' : 'is';
    return `Nothing here is known to hold what your aim waits on: ${name} ${are} still to be explored.`;
  }
  // The aim's Stand where the company stands (AimStand, OR-8751), each of its readings this class's, made when asked.
  static standing(campaign: CampaignView, screen: { place: { id: string } }, lead: AimLead): AimStand {
    return new AimStand(AimLeading.stand(campaign, screen), lead, WaysOfAim.of(campaign, screen.place.id, lead),
      AimAside.standingOf.bind(AimAside, campaign));
  }
  private static standingOf(campaign: CampaignView, kind: keyof Standing, stand: Stand, lead: AimLead):
    Standing[keyof Standing] {
    switch (kind) {
      case 'guard': return this.guarded(campaign, stand, lead);
      case 'shut': return this.shut(campaign, stand, lead);
      case 'far': return this.far(campaign, stand, lead);
      case 'spent': return this.spent(campaign, stand, lead);
      case 'demand': return AimDemand.stands(campaign, stand, lead);
      case 'across': return this.across(campaign, stand, lead);
      case 'lies': return AimLeading.lies(campaign, stand);
      case 'within': return this.within(campaign, stand, lead);
      case 'braces': return this.braces(campaign, stand, lead);
      case 'deeper': return this.deeper(campaign, stand, lead);
      default: return this.help(campaign, stand, true);
    }
  }
  private static world(campaign: CampaignView) { return campaign.world; }
  static readonly unmapped = 'That lies past the edge of this country, and you have no map of the land yet.';
  // The first place of the known way on to the lead's step, or a place a way from here where the company knows what
  // the aim names to be (the dead of the crypt's job, in the ossuary past the crypt, the lead's step the yard's
  // locked door), where a keeper met there is beyond the company (Guarded): that place, its keeper by name, and whether
  // it is the step's own place. A place passed through on the way is kept so only within a site or below ground,
  // where to go in is to meet its keeper (the charnel passage's old rat, between the ossuary and the undercroft); open
  // ground is walked across past those who warn there (the bailiff's men on a town's green, on the golden walk's way
  // back to Holgar's).
  static guarded(campaign: CampaignView, stand: Stand, lead: AimLead):
    { room: string; keeper: string; step: boolean } | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, here = stand.here, o = Undertakings.followed(campaign);
    const step = new Set(lead.next.map(id => CompanyRecall.where(campaign, id) ?? id));
    const named = new Set([...o ? Processes.of(campaign, o).about : []]
      .flatMap(id => CompanyRecall.where(campaign, id) ?? []));
    const first = KnownWays.first(campaign, here, id => id !== here && step.has(id), { able: true });
    const near = [...named].filter(id => id !== here && KnownWays.first(campaign, here, x => x === id) === id);
    for (const room of [first, ...near]) {
      const keeper = room && Guarded.beyond(campaign, room), space = room ? byId.get(room)?.space : undefined;
      const at = !!room && (step.has(room) || named.has(room));
      if (keeper && (at || !!SiteOutsides.siteOf(byId, room!) || space?.shelter === 'underground' || !!space?.depth)) {
        return { room: room!, keeper, step: at };
      }
    }
    // Or open country on the only way there, where the company would be stopped; or on the only way on it knows of.
    return WaysRound.barred(Guarded.beyond.bind(Guarded, campaign), VisitedPlaces.of(campaign, campaign.playerActor!),
      () => [...step].flatMap(to => to === here ? [] : [Itineraries.plan(campaign, to)]))
      ?? KeptOff.of({ campaign }, here, step);
  }
  // Whether the lead's step lies across the hex with no map carried (KnownWays.unmapped), the lead's ruling on OR-8741
  // (19 December: unmapped is the lead's step's, never a row the aims pass by), where the company was told it lies
  // (AimLeading.lying), or where its author says it is gone to by (AimLeading.route).
  // Every place it lies, where there are several: one of them within the hex is gone to without a map.
  static across(campaign: CampaignView, stand: Stand, lead: AimLead): boolean {
    const at = AimLeading.lying(campaign, lead), by = AimLeading.route(campaign, stand)?.next ?? [];
    return (at.length > 0 && at.every(id => KnownWays.unmapped(campaign, stand.here, [id])))
      || KnownWays.unmapped(campaign, stand.here, by);
  }
  // Help to be had for the aim followed (Outmatched.needed), where a known way reaches them. Or, near (the lead's
  // ruling on OR-8741, 19 December), help at hand as the rows draw it: its fight beyond the company, or a keeper met
  // barring its way with someone who would go along (reading), here, one way from here (the first place of the known
  // way theirs, or holding them), or at a known journey's end (Itineraries.destinations: travel to the taproom).
  static help(campaign: CampaignView, stand: Stand, near = false): { who: string; at: string } | undefined {
    // Read once for each of the player's revisions (PlayerRevision.reading), aim followed and place (the glance and
    // AimContinuity both ask it: glance-kite).
    const key = `aim help|${Undertakings.followed(campaign)?.id ?? ''}|${stand.here}|${near}`;
    return PlayerRevision.of(campaign).reading(key, () => this.helping(campaign, stand, near));
  }
  private static helping(campaign: CampaignView, stand: Stand, near: boolean): { who: string; at: string } | undefined {
    const here = stand.here, needed = Outmatched.needed(campaign, here).help;
    if (!near) {
      return needed && (needed.at === here || KnownWays.first(campaign, here, id => id === needed.at))
        ? needed : undefined;
    }
    const help = needed ?? (this.of(campaign, { place: { id: here } }, false) && Outmatched.helper(campaign));
    if (!help || help.at === here) { return help || undefined; }
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const first = KnownWays.first(campaign, here, id => id === help.at);
    const step = !!first && Spatial.ancestry(byId, help.at).some(e => e.id === first);
    return step || Itineraries.destinations(campaign).some(d => d.id === help.at) ? help : undefined;
  }
  // The aim's place shut to the company from here (Shut), unread, or a keeper beyond the company there: not where
  // the bar itself is the step, or the means.
  static shut(campaign: CampaignView, stand: Stand, lead: AimLead): string | undefined {
    if (['barred', 'means', 'placed', 'route'].includes(lead.source) || !lead.next[0]) { return undefined; }
    // Where the company knows the one it names to be, never where they went unseen (OR-880).
    const to = CompanyRecall.where(campaign, lead.next[0]);
    const def = Undertakings.followed(campaign), unread = to && def ? Unread.at(campaign, to, def) : undefined;
    if (unread) { return Unread.said(campaign, unread); }
    if (!to || to === stand.here) { return undefined; }
    const keeper = Guarded.beyond(campaign, to);
    const shut = !keeper ? AimMeans.shutFrom(campaign, stand.here, to) : undefined;
    return keeper ? Guarded.at(campaign, { room: to, here: stand.here }, keeper)
      : shut && Shut.said(campaign, shut);
  }
  // A danger beyond the company at the end of its step across the hex (Guarded.far), once it carries the map to go by:
  // the map itself is earned first, which no one is the worse for.
  static far(campaign: CampaignView, stand: Stand, lead: AimLead): string | undefined {
    if (['barred', 'means', 'placed', 'route'].includes(lead.source) || !lead.next[0]
      || this.across(campaign, stand, lead)) { return undefined; }
    const to = CompanyRecall.where(campaign, lead.next[0]);
    return Guarded.far(campaign, stand.here, [...to ? [to] : [], ...Undertakings.waits(campaign).reached]);
  }
  // The site the aim's step goes to, or is in, with nothing of it left open to the company as it stands
  // (SiteRest): said so. Never where the step is something within it (hidden, to be learned, barred, the
  // author's route).
  // Nor where the step is here, but in the site the aim names whole (within): its dead ends had said that what it
  // waits on was still to be found, with the rest of the barrow past more than the company could take (OR-10378).
  // Nor where the step is known to lie further in, by no way from here (beyond), past what is heard to hold the way on:
  // in the keep's gate-passage, the wolves of the bailey heard, nothing at all had been led (OR-10761).
  static spent(campaign: CampaignView, stand: Stand, lead: AimLead): string | undefined {
    const site = this.into(campaign, stand, lead), byId = EntityIndex.of(campaign.module.entities).byId;
    if (!site || !SiteRest.dreaded({ campaign }, stand.here, site)) { return undefined; }
    // Where a way open from here goes on into a room of it not yet been to, the aim is still set aside (what is left
    // lies past bands beyond the company, and the gold goes home: honest-start's debtor), but never said as "nothing
    // more is open" beside that way, which is untrue (OR-10211; impatient-presser-v3-2, P33/P45).
    const recall = CompanyRecall.of(campaign), name = CompanySenses.label(campaign, site);
    const on = stand.ways.some(w => !w.barred && !recall.been(w.to) && SiteOutsides.siteOf(byId, w.to) === site);
    const first = AimGrown.first(CompanyLodging.earned(campaign));
    return on ? SiteRest.past(name, first) : SiteRest.spent(name, first);
  }
  // That site, gone into already; none where the step is something known within it.
  private static into(campaign: CampaignView, stand: Stand, lead: AimLead): string | undefined {
    const next = lead.next[0];
    if (!next || !(['toward', 'deeper', 'beyond'].includes(lead.source) || this.within(campaign, stand, lead))) {
      return undefined;
    }
    // Nor where what it waits on lies unfound at the place led to, gone past on the way in (AimLeading.passed): the
    // site is not spent, it is there (OR-10863: "nothing more of the old woods is open", the way back up to the air
    // shaft gold beside it).
    if (Undertakings.waits(campaign).searched.includes(next)) { return undefined; }
    // Or the step the site's own outside, from the road to it: led there and turned back at it, to and fro (OR-10761).
    const byId = EntityIndex.of(campaign.module.entities).byId;
    // From within it, a step to its outside goes out of it, not into it: under the fallen stones, the stair their aim
    // named beside them, the page had said that nothing more of the woods was open, and led off into them (OR-12452).
    const out = SiteOutsides.of(this.world(campaign), byId).get(next), mine = SiteOutsides.siteOf(byId, stand.here);
    const site = SiteOutsides.siteOf(byId, next) ?? (out !== mine ? out : undefined);
    return site && SiteRest.goneInto({ campaign }, site) ? site : undefined;
  }
  // Whether what is left of that site lies only past a fight the one who plays could fall in (SiteRest.risked).
  static braces(campaign: CampaignView, stand: Stand, lead: AimLead): boolean {
    const site = this.into(campaign, stand, lead);
    return !!site && SiteRest.risked({ campaign }, stand.here, site);
  }
  // Who of the company needs mending (AimHurt.needing), the aim's own way read for the one who plays.
  static hurt(campaign: CampaignView, screen: Screen): Set<string> {
    return AimHurt.needing(campaign.playerActor, screen, () => {
      const lead = Undertakings.followed(campaign) && AimLeading.at(campaign, screen);
      return !!lead && this.standing(campaign, screen, lead).braces;
    });
  }
  static reading(campaign: CampaignView, screen: Screen): { help?: { who: string; at: string } } {
    const out = Outmatched.reading(campaign, screen);
    if (out.help) { return out; }
    // Where the company knows them to be (Outmatched.helper: OR-881).
    const help = this.of(campaign, screen, false) && Outmatched.helper(campaign);
    return help ? { help } : {};
  }
  // A candidate with the set-aside aim's reasons taken off it, and no reason at all to go into the keeper's room
  // (the son at Windtower's door had been led in again by the door itself, a way not yet tired of). Nor to set out for
  // where the aim is, a journey led for that alone: for want of anything else the page had led a mage out to the
  // barrow, and from its first room, seen whole, back to the landing, three times over (her first hour on s0).
  static strip(c: Candidate, screen: Screen, room: string): Candidate {
    // Unless it is the only way on from here (Windtower's well-chamber, its one way out past the lookouts: OR-411),
    // which leads plain, for no reason.
    const open = screen.exits.filter(e => !e.blocked), only = open.length === 1 && open[0]!.destination.id === room;
    const into = !only && !!c.exit && screen.exits.some(e => e.id === c.exit && e.destination.id === room);
    const whys = c.whys.filter(w => !['named', 'toward', 'advance', 'about', 'bound', 'leads'].includes(w));
    return into ? { ...c, whys: [], held: true }
      : { ...c, whys, ...c.kind === 'travel' && c.whys.length && !whys.length ? { held: true as const } : {} };
  }
  // What stands, said, where nothing offered acts on the aim's step (AimContinuity's last word), read of the lead that
  // step is (OR-10378): the bar, the way known and not open from here, the way not known, the day it waits for, or
  // who it waits for here.
  // Only where nothing the company knows bears on the aim: never where it knows a place the aim names (GoldBreach).
  static readonly unfound = 'Nothing here bears on your aim now: what it waits on is still to be found.';
  static frontier(campaign: CampaignView, here: string, lead: AimLead, tried: boolean): string {
    const byId = EntityIndex.of(campaign.module.entities).byId, bar = lead.next[0]!;
    if (lead.source === 'barred') { return Shut.stood(campaign, bar, tried); }
    const def = Undertakings.followed(campaign), due = def && AimWaits.dueSaid(campaign, def);
    // Known to lie further in, by no way from here: the site, still to be explored.
    if (['hidden', 'taught', 'beyond'].includes(lead.source) && bar !== here) {
      return this.deeper(campaign, KnownWays.stand(campaign, here), lead);
    }
    // Where the way is to be waited out and nothing here waits it out now, that it is shut and by what (OR-10860).
    const shut = lead.source === 'placed' && def && KnownWays.shut(campaign, here, Processes.of(campaign, def).about);
    if (shut) { return shut; }
    if (!['toward', 'route'].includes(lead.source)) {
      return due ?? this.waiting(campaign, here, def);
    }
    // Known where a journey there is planned (OR-6020: said with Thea down, the way to Skelder Moor's gate planned), or
    // the company has been there; else, where no way it knows comes there, not.
    if (!Itineraries.plan(campaign, bar) && !this.been(campaign, bar)) {
      const at = AimLeading.lying(campaign, lead);
      if (at.some(id => AimLeading.unknown(campaign, here, id))) {
        return this.unknown(campaign, bar, this.barring(campaign, here));
      }
      if (at[0] === bar && !byId.get(bar)?.space) {
        return due ?? (def && AimWaits.ahead(campaign, def)) ?? this.unfound;
      }
    }
    // In it already, what it waits on is still to be found there, or whom it waits for is away.
    if (KnownWays.within(EntityIndex.of(campaign.module.entities).byId, here, bar)) {
      return due ?? this.waiting(campaign, here, def);
    }
    // What keeps the way shut, in its author's words, where it opens only while something is so and no act waits that
    // out (OR-10561): "The sea is over the causeway." Else how far it is, and by where (AimWayOn).
    return KnownWays.shut(campaign, here, new Set([bar])) ?? this.onward(campaign, bar);
  }
  private static been(campaign: CampaignView, place: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')].some(id => KnownWays.within(byId, id, place));
  }
  // Led to at a risk, its row drawn with what it risks, in no gold: the page never names a way it does not offer
  // (OR-10562: a dragon challenged, "Attack Avarrax: your aim's way, at a risk", and no such row).
  static led(acts: Promoted[], row: Promoted): { acts: Promoted[]; continuance: Continuance } {
    return { acts: acts.some(a => a.choice === row.choice) ? acts : [...acts.slice(0, Promotion.all - 1), row],
      continuance: { kind: 'led', witness: row.choice, said: Guarded.risky(row.label, !!row.exit && !!row.to) } };
  }
  // The way on to the aim's step, but into a fight that could end the company, or with no coming back: that said, never
  // that the site is still to be explored.
  static risked(cands: Candidate[], grave: readonly string[], to: (c: Candidate) => boolean): Candidate | undefined {
    return cands.find(c => c.kind === 'way' && to(c) && c.marks.some(m => grave.includes(m.kind)));
  }
  // At a place the aim names, with nothing to do for it: who it waits for there, else that nothing here will do now.
  static readonly idled = 'This is where your aim is, but nothing that would further it can be done here now.';
  // At a place where the aim may be ended one way or another (OR-11112): no act is gold, and none is recommended.
  static readonly forked = 'This is where your aim is. How it ends is yours to choose.';
  // Whom it waits for here, or what hour (AimWaits.ahead); else what the place itself says of it.
  private static waiting(campaign: CampaignView, here: string, def?: Objective): string {
    const away = def && AimWaits.away(campaign, def, here);
    if (away) { return `Your aim waits for ${CompanySenses.label(campaign, away)}, who is not here now.`; }
    return (def && (AimWaits.ahead(campaign, def) ?? this.idle(campaign, here, def) ?? this.apart(campaign, here, def)))
      ?? this.unfound;
  }
  private static idle(campaign: CampaignView, here: string, def: Objective): string | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, { about } = Processes.of(campaign, def);
    const line = new Set(Spatial.ancestry(byId, here).map(e => e.id)), at = [...about].some(id => line.has(id));
    // Of two places its author names, the other still to be come to and no way to it known: that is what it wants, not
    // something to do here (OR-10565).
    const other = (def.toward ?? []).find(id => byId.get(id)?.space && !line.has(id) && !this.been(campaign, id));
    if (at && other && this.wayless(campaign, here, other)) { return this.unknown(campaign, other); }
    return at ? SiteRest.seen({ campaign }, here, about) ?? this.idled : undefined;
  }
  // Whether a place lies in the site the company is in.
  private static beside(campaign: CampaignView, here: string, place: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, here);
    return !!site && !!byId.get(place)?.space && SiteOutsides.siteOf(byId, place) === site;
  }
  // A room of that site never been to, that no way known comes to.
  private static further(campaign: CampaignView, here: string, place: string): boolean {
    return this.beside(campaign, here, place) && !this.been(campaign, place) && this.wayless(campaign, here, place);
  }
  private static wayless(campaign: CampaignView, here: string, place: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return !KnownWays.way(campaign, here, id => KnownWays.within(byId, id, place), { barred: true });
  }
  // Elsewhere, its rules naming a place its author sends no one toward, and no way known comes there: that said, never
  // that what it waits on is still to be found (OR-8125: that Hightown drifts north, an aim taken up in the Corrow,
  // said nothing of Hightown there or anywhere outside). So of a room of the site the company is in, never come to
  // (the foreman's office under the Blind Shaft, from the bat chimney).
  private static apart(campaign: CampaignView, here: string, def: Objective): string | undefined {
    const to = [...Processes.of(campaign, def).about].find(id => AimLeading.unknown(campaign, here, id)
      || this.further(campaign, here, id));
    return to && this.unknown(campaign, to);
  }
  private static unknown(campaign: CampaignView, place: string, on = ''): string {
    return `You do not know the way to ${CompanySenses.label(campaign, place)} yet${on}.`;
  }
  // What stands across every way on from here that the company has not been by, where something does: it is the reason,
  // and what to try. At a fold below a king's howe the page had said that the way there was not known, and no more, the
  // one gap up onto the ridge strung with tins, and both ways past them led (OR-11779).
  private static barring(campaign: CampaignView, here: string): string {
    const on = KnownWays.stand(campaign, here).ways.filter(w => !this.been(campaign, w.to)), bar = on[0]?.bars;
    return bar && on.every(w => w.barred && !!w.bars)
      ? `, and ${CompanySenses.label(campaign, bar)} bars the way on from here` : '';
  }
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
  // An aim whose place is known, no way there shut, and nothing offered here leads to it (frontier): how far off it is
  // and by where the way goes, or that no way there is known from here. "The way toward X is known, but nothing here
  // goes on along it now" had been said for all of these: at the foot of a locked tower (KnownWays.shut), and in open
  // country an hour and a half from the door.
  private static onward(campaign: CampaignView, to: string): string {
    // Of someone, to where the company knows them to be: at the ore pass, two rooms from the miner it had found, the
    // page had said that it knew no way to them (OR-11797).
    const plan = Itineraries.plan(campaign, CompanyRecall.where(campaign, to) ?? to);
    const name = CompanySenses.label(campaign, to);
    if (!plan?.legs.length) { return `You know of ${name}, and of no way there from here.`; }
    const first = CompanySenses.label(campaign, plan.legs[0]!.to), on = plan.legs.length > 1;
    const far = `${this.time(plan.minutes)} from here${on ? `, by ${first}` : ''}`;
    return `${this.upper(name)} is ${plan.toward ? `somewhere in ${plan.toward}, ` : ''}${far}.`;
  }
  // To the nearest ten minutes, as a walk is reckoned by those who take it.
  private static time(minutes: number): string {
    return minutes < 10 ? 'a few minutes' : FictionalTime.spoken(Math.round(minutes / FictionalTime.minutesPerTick));
  }
}
