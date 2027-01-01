import { Counted } from '../counted';
import type { CampaignView } from '../campaign-view';
import { type Objective, EntityIndex, ModuleWriter, Spatial } from 'kyr-lang';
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
import { AimBesides } from './aim-besides';
import { HandsSought } from './hands-sought';
import { Outmatched } from './outmatched';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { Undertakings } from './undertakings';
import { CampaignReading } from './campaign-reading'; import { CompanyRecall } from './company-recall';
import { AimWaits } from './aim-waits'; import { CompanySaid } from './company-said';
import { CompanySenses } from './company-senses';
import { VisitedPlaces } from './visited-places';
import { Itineraries } from './itinerary';
import { SupplySought } from './supply-sought'; import { WaysRound } from './ways-round';
import { AimReason } from './aim-reason'; import { AimRecourses } from './aim-recourses';
import { AimStand, type Standing } from './aim-stand'; import { WaysOfAim } from './ways-of-aim';
import { Processes, type Recourse } from '../process'; import { FictionalTime } from '../time';

type Barring = Pick<AimReason, 'said' | 'room'>;
// An aim set aside, from anywhere, while its way is barred by a keeper the company has met there and reckons beyond
// it, and no help is to be had (the coordinator's call, 24 November, on OR-411 with OR-412): its ways lead no more,
// the notice or the next true lead takes over, and the need says why it waits. It is not lost: once the company is
// strong enough (someone joins, a level is gained) the keeper is no longer beyond it, and the aim leads again. Where
// help can be hired, the help leads first (Outmatched), and the aim is not set aside.
export class AimAside {
  // What bars the followed aim's way, said as a need: a keeper met there, or a fight at its end that whoever would go
  // along asks too much for (HandsSought); none where nothing does, or where help is to be had.
  static of(campaign: CampaignView, screen: { place: { id: string } }, help: boolean): Barring | undefined {
    return help ? undefined : this.keeper(campaign, screen) ?? HandsSought.waits({ campaign }, screen.place.id);
  }
  static keeper(campaign: CampaignView, screen: { place: { id: string } }): AimReason | undefined {
    const lead = AimLeading.at(campaign, screen), next = lead?.next[0], party = campaign.playerActor;
    const o = Undertakings.followed(campaign);
    if (!party || !next || !o) { return undefined; }
    // What the aim waits on to be found or learned here is not beyond the keeper (Neblalac's hall: the pillar's marks
    // to read, and the aim had been set aside for the hounds past the water-stair, nothing gold: test/gold-thread).
    if (['hidden', 'taught'].includes(lead!.source) && next === screen.place.id) { return undefined; }
    const names = Processes.of(campaign, o).about, { sites, rooms } = this.about(campaign, [next, ...names]);
    // Nor the room the company stands in: come in among its keeper unfought, the way on out of it is no way past it
    // (OR-7767: in the adit, the goblins there, the switch on the way to the pump-room's spider had been nothing gold).
    // And what bars a way on from here, the step (AimLeading's barred): the known way runs through that way alone.
    const way = lead!.source === 'barred' ? this.barred(campaign, screen, next) : this.way(campaign, screen, next);
    const met = this.met(campaign, screen, sites, way) ?? this.reached(campaign, screen, sites);
    return met ? AimReason.held(() =>
      `Your aim waits: ${Guarded.said(met.name, met.keeper, Guarded.held(campaign, met.id, met.keeper))}`, met.id)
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
  static way(campaign: CampaignView, screen: { place: { id: string } }, next: string):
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
    names: ReadonlySet<string>): AimReason | undefined {
    for (const room of rooms) {
      const keeper = room === here && !names.has(here) ? undefined : Guarded.keeper(campaign, room);
      if (keeper && !names.has(keeper)) {
        return AimReason.held(() =>
          `Your aim waits: ${Guarded.at(campaign, { room, here }, Guarded.named(campaign, keeper))}`, room);
      }
    }
    return undefined;
  }
  // Whether the aim followed is held back from the company where it stands, as the world has it (OR-8712), or stands
  // open to it. Help to be had that a known way reaches leads (Recourses); else a keeper met (of),
  // its place shut, unread or beyond the company, the first way there into a keeper beyond it, its site spent, or its
  // step across the hex with no map. Never the company's own state (dark, someone down, weary), which is what to do
  // first, not a step beyond it: the session goes back to a set-aside aim by it (Pursuit.resume), as the page's
  // frontier says it (AimContinuity).
  static stands(campaign: CampaignView, stand: Stand): boolean {
    const lead = AimLeading.of(campaign, stand);
    const { by, hand } = Outmatched.recourse(campaign, stand.here) ?? {};
    const asked = !!hand && by !== 'keeper' && (hand.at === stand.here || !!hand.by);
    return !!lead?.next[0] && !asked
      && !!(this.against(campaign, stand, lead) ?? HandsSought.waits({ campaign }, stand.here));
  }
  // The same whatever help there is, reckoned from one place wherever the company stands; or the way on of its site
  // held (held): what an aim set aside is kept by, asked again of the company as it is (AimAgain).
  static kept(campaign: CampaignView, from: string): AimReason | undefined {
    return this.otherwise(campaign, from) ?? AimReason.of(HandsSought.waits({ campaign }, from)?.said);
  }
  // The same, but for hands that ask more than the company has (HandsSought): whatever else keeps it.
  static otherwise(campaign: CampaignView, from: string): AimReason | undefined {
    const stand = AimLeading.stand(campaign, { place: { id: from } }), lead = AimLeading.of(campaign, stand);
    return !lead?.next[0] ? undefined : this.against(campaign, stand, lead)
      ?? (this.held(campaign, lead, from) ? AimReason.held(() => this.deeper(campaign, stand, lead)) : undefined);
  }
  // The same, of what is at that place or past it alone: neither the want of a map, nor what is told of a place across
  // the hex, which is as true of any other place, and by which the aim goes on after all once nothing nearer leads
  // (AimBarred.far): a warrior told that what keeps Cloudtower is beyond one alone was never led there again.
  static keeps(campaign: CampaignView, from: string): boolean {
    const by = this.kept(campaign, from);
    return by ? !by.away : this.walked(campaign, AimLeading.stand(campaign, { place: { id: from } }));
  }
  // Every way on from there been along since, so that the aim's step reads as there itself: what is left of its site
  // still lies past what the company cannot take (SiteRest.dreaded). Asked no further, a stop at the door of a
  // hold was let go once the hall inside had been looked into, its bears standing there, and from the moor the gold
  // went back in to them.
  private static walked(campaign: CampaignView, stand: Stand): boolean {
    const site = SiteOutsides.siteOf(EntityIndex.of(campaign.module.entities).byId, stand.here);
    return AimLeading.of(campaign, stand)?.source === 'here' && !!site && SiteRest.dreaded({ campaign }, stand.here, site);
  }
  // Where the step of the aim followed is, from where the company stands.
  static whither(campaign: CampaignView): string | undefined {
    const here = Knowing.here(campaign), next = here && AimLeading.at(campaign, { place: { id: here } })?.next[0];
    return next ? CompanyRecall.where(campaign, next) : undefined;
  }
  private static against(campaign: CampaignView, stand: Stand, lead: AimLead): AimReason | undefined {
    const { here } = stand, next = lead.next[0]!;
    return this.keeper(campaign, { place: { id: here } }) ?? this.closed(campaign, stand, lead)
      ?? AimReason.of(AimMeans.dear(campaign, lead) ?? SupplySought.dear({ campaign })
        ?? LightSought.dear(campaign, stand))
      ?? AimReason.of(this.far(campaign, stand, lead), true)
      ?? (this.gone(campaign, stand, lead) ? new AimReason(() => this.spent(campaign, stand, lead)!) : undefined)
      ?? this.warned(campaign, here, this.guarded(campaign, stand, lead))
      ?? AimReason.of(KnownWays.unmapped(campaign, here, [CompanyRecall.where(campaign, next) ?? next,
        ...AimLeading.route(campaign, stand)?.next ?? []]) ? this.unmapped : undefined, true);
  }
  private static warned(campaign: CampaignView, here: string, by?: { room: string; keeper: string }) {
    return by && AimReason.held(() => Guarded.at(campaign, { room: by.room, here }, by.keeper), by.room);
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
  // held: the way on of a site that goes in among such dwellers, to a room of it not yet seen; or, from a room of it
  // (here), to one the aim names. The sister's aim names the king's hall, with more of her barrow still to be seen, and
  // was let go on to it again for a friend who made no odds and for a night slept: s0's warrior went down to its door
  // to be told the same three times over, other work in hand all the while (28 December, DR-510).
  // Or under a town, in no site, where what is heard past the next way stops the page from leading in by it: the aim
  // had been let go on at each who joined, and iscoed's warrior went down to the vault's stair and up again for the
  // next, three times, two of them standing at one counter (OR-14273).
  static held(campaign: CampaignView, lead: AimLead, here?: string): string | undefined {
    const { byId } = EntityIndex.of(campaign.module.entities), deeper = lead.source === 'deeper';
    const on = deeper ? lead.next[0] : lead.source === 'toward' && here ? AimLeading.along(campaign, lead, here)[0] : undefined;
    if (!on || deeper || SiteOutsides.siteOf(byId, on)) { return on && Guarded.hostile(campaign, on) ? on : undefined; }
    return byId.get(on)?.space?.shelter === 'underground' && Guarded.dreading(campaign, on) ? on : undefined;
  }
  private static deeper(campaign: CampaignView, stand: Stand, lead: AimLead): string {
    const byId = EntityIndex.of(campaign.module.entities).byId, on = this.held(campaign, lead, stand.here);
    if (on) {
      const over = Guarded.over(campaign, on);
      return SiteRest.held(CompanySenses.label(campaign, on), { ...this.wanted(campaign), over });
    }
    const shut = lead.source === 'deeper' && stand.ways.find(w => w.to === lead.next[0] && w.barred && !w.bars && !w.guarded);
    if (shut) { return SiteRest.unopened(CompanySenses.label(campaign, shut.to)); }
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
      case 'demand': return AimRecourses.demand(campaign, stand.here);
      case 'light': return AimRecourses.light(campaign, stand.here);
      case 'across': return this.across(campaign, stand, lead);
      case 'lies': return AimLeading.lies(campaign, stand);
      case 'within': return this.within(campaign, stand, lead);
      case 'deeper': return this.deeper(campaign, stand, lead);
      default: return this.helped(campaign, stand);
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
  // Help at hand for the aim followed (the lead's ruling on OR-8741, 19 December): what stands in its way that more
  // hands would get past, and whoever is to be asked, here, a way from here, or at a journey's end (Recourses).
  static helped(campaign: CampaignView, stand: Pick<Stand, 'here'>): Recourse | undefined {
    const at = Outmatched.recourse(campaign, stand.here);
    return at?.hand?.near ? at : undefined;
  }
  // The aim's place shut to the company from here (Shut), unread, or a keeper beyond the company there: not where
  // the bar itself is the step, or the means.
  static shut(campaign: CampaignView, stand: Stand, lead: AimLead): string | undefined {
    return this.closed(campaign, stand, lead)?.said;
  }
  private static closed(campaign: CampaignView, stand: Stand, lead: AimLead): AimReason | undefined {
    if (['barred', 'means', 'placed', 'route'].includes(lead.source) || !lead.next[0]) { return undefined; }
    // Where the company knows the one it names to be, never where they went unseen (OR-880).
    const to = CompanyRecall.where(campaign, lead.next[0]);
    const unread = AimRecourses.unread(campaign, stand.here);
    if (unread) { return AimReason.of(Unread.said(campaign, unread)); }
    if (!to || to === stand.here) { return undefined; }
    const keeper = Guarded.beyond(campaign, to);
    const shut = !keeper ? AimMeans.shutFrom(campaign, stand.here, to) : undefined;
    return keeper ? this.warned(campaign, stand.here, { room: to, keeper })
      : AimReason.of(shut && Shut.said(campaign, shut));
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
    const site = this.gone(campaign, stand, lead);
    // Never said as "nothing more is open", which is untrue beside a way open from here into a room of it not yet been
    // to (OR-10211; impatient-presser-v3-2, P33/P45).
    return site && this.past(campaign, site, !SiteRest.felling({ campaign }, stand.here, site));
  }
  static past(campaign: CampaignView, site: string, over: boolean): string {
    return SiteRest.past(CompanySenses.label(campaign, site), { ...this.wanted(campaign), over });
  }
  private static gone(campaign: CampaignView, stand: Stand, lead: AimLead): string | undefined {
    const site = this.into(campaign, stand, lead);
    return site && SiteRest.dreaded({ campaign }, stand.here, site) ? site : undefined;
  }
  private static wanted(campaign: CampaignView): { first: string; alone: boolean } {
    const { partyIds } = campaign.readout;
    return { first: Guarded.wants(campaign), alone: CompanySaid.alone(partyIds) };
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
        return due ?? (def && AimWaits.ahead(campaign, def)) ?? this.unplaced(campaign, bar) ?? this.unfound;
      }
    }
    // In it already, what it waits on is still to be found there, or whom it waits for is away.
    if (KnownWays.within(EntityIndex.of(campaign.module.entities).byId, here, bar)) {
      return due ?? this.waiting(campaign, here, def);
    }
    // What keeps the way shut, in its author's words, where it opens only while something is so and no act waits that
    // out (OR-10561): "The sea is over the causeway." Else how far it is, and by where (AimWayOn).
    return KnownWays.shut(campaign, here, new Set([bar])) ?? this.onward(campaign, here, bar);
  }
  // Toward somebody the company knows no place of: that is what the aim waits on, by name. Told of the bounty on Thane
  // Mórrach, a company read for ten pages that nothing where it stood bore on it (OR-12844).
  // Never that nobody has told it of one it has met: where it last saw them, and that they are gone (OR-13417).
  static unplaced(campaign: CampaignView, who: string): string | undefined {
    if (!Object.hasOwn(campaign.readout.inhabitants, who)) { return undefined; }
    const name = CompanySenses.label(campaign, who), last = CompanyRecall.of(campaign).lastAt(who);
    const [were, are] = Counted.several(name) ? ['were', 'are'] : ['was', 'is'];
    return last ? `${this.upper(name)} ${were} last seen at ${CompanySenses.label(campaign, last)}, and ${are} not there now.`
      : `Nobody has told you where ${name} ${are}.`;
  }
  private static been(campaign: CampaignView, place: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')].some(id => KnownWays.within(byId, id, place));
  }
  // Led to at a risk, its row drawn with what it risks, in no gold: the page never names a way it does not offer
  // (OR-10562: a dragon challenged, "Attack Avarrax: your aim's way, at a risk", and no such row).
  static led(given: Promoted[], row: Promoted): { acts: Promoted[]; continuance: Continuance } {
    const acts = AimBesides.risksLast(given, row);
    return { acts: acts.some(a => a.choice === row.choice) ? acts : [...acts.slice(0, Promotion.all - 1), row],
      continuance: { kind: 'led', risk: true, witness: row.choice, said: Guarded.risky(row.label, !!row.exit && !!row.to) } };
  }
  // The way on to the aim's step, but into a fight that could end the company, or with no coming back: that said, never
  // that the site is still to be explored.
  static risked(cands: Candidate[], grave: readonly string[], to: (c: Candidate) => boolean): Candidate | undefined {
    return cands.find(c => c.kind === 'way' && to(c) && c.marks.some(m => grave.includes(m.kind)));
  }
  // At a place the aim names, with nothing to do for it: who it waits for there, else that nothing here will do now.
  static readonly idled = 'This is where your aim is, but nothing that would further it can be done here now.';
  // Whom it waits for here, or what hour (AimWaits.ahead); else what the place itself says of it.
  private static waiting(campaign: CampaignView, here: string, def?: Objective): string {
    const away = def && AimWaits.away(campaign, def, here);
    if (away) { return `Your aim waits for ${CompanySenses.label(campaign, away)}, who is not here now.`; }
    return (def && (AimWaits.ahead(campaign, def) ?? this.idle(campaign, here, def) ?? this.apart(campaign, here, def)))
      ?? (def && AimWaits.unmet(campaign, def) ? this.stranger : this.unfound);
  }
  // Only somebody the company does not know could do what it waits on: said so, and never who. Promised that seven
  // names would be cast on a bell, a cleric read on five pages of a small town that what it waited on was still to be
  // found, and was led to other work, the founder's road out of its green never taken (OR-13145).
  static readonly stranger = 'Your aim waits for somebody you have not met yet.';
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
  private static onward(campaign: CampaignView, here: string, to: string): string {
    // Of someone, to where the company knows them to be: at the ore pass, two rooms from the miner it had found, the
    // page had said that it knew no way to them (OR-11797).
    // Of one it knows no place of, that, and never that it knows no way there (OR-13417).
    const at = CompanyRecall.where(campaign, to), lost = at ? undefined : this.unplaced(campaign, to);
    if (lost) { return lost; }
    const plan = Itineraries.plan(campaign, at ?? to), name = CompanySenses.label(campaign, to);
    if (!plan?.legs.length) { return KnownWays.shut(campaign, here, new Set([at ?? to])) ?? `You know of ${name}, and of no way there from here.`; }
    const first = CompanySenses.label(campaign, plan.legs[0]!.to), on = plan.legs.length > 1;
    const far = `${this.time(plan.minutes)} from here${on ? `, by ${first}` : ''}`;
    // Somebody is one, however their name ends ("Arannis are 10 minutes from here").
    const many = !CampaignReading.pronoun(campaign, to) && Counted.several(name);
    return `${this.upper(name)} ${many ? 'are' : 'is'} ${plan.toward ? `somewhere in ${plan.toward}, ` : ''}${far}.`;
  }
  // To the nearest ten minutes, as a walk is reckoned by those who take it.
  private static time(minutes: number): string {
    return FictionalTime.about(minutes);
  }
}
