import type { CampaignView } from '../campaign-view';
import { type Entity, type Objective, Delta, EntityIndex, Spatial } from 'kyr-lang';
import type { WayOn } from '../process';
import type { Stand } from './stand';
import { AimAdvances } from './aim-advances';
import { AimChain } from './aim-chain'; import { AimClears, type Cleared } from './aim-clears'; import { SupplySought } from './supply-sought';
import { Undertakings } from './undertakings';
import { CompanyRecall } from './company-recall'; import { KeptOff } from './kept-off';
import { KnownWays } from './known-ways'; import { Knowing } from './knowing';
import { AimMeans } from './aim-means';
import { AimWords } from './aim-words';
import { CompanySenses } from './company-senses';
import { Passages } from './passages';
import { PlayerRevision } from './player-revision';
import { AimPlaced } from './aim-placed'; import { AimSought } from './aim-sought';
import { AimWaits } from './aim-waits'; import { Guarded } from './guarded';
import { RegionIds } from '../region-ids'; import { SiteOutsides } from './site-outsides'; import { Shut } from './shut'; import { Stranded } from './stranded';
import { SiteRest } from './site-rest'; import { LeadBears, type Toward } from './lead-bears';
import { Keepers, Processes, type ProcessTarget } from '../process';

// Where the next step of the aim followed was learned (US-07, PD-08): the way its author says it is gone to by, not
// yet taken (route); what it is toward, not yet come to (toward); at it, where what it waits on is hidden (hidden) or
// to be learned (taught) or come to (beyond) further in, or what bars the way there (barred); or nothing further in,
// its business here (here).
// Or, with every way into it the company knows shut for what it has not got, whoever sells what would open one (means).
// Or where what it waits on comes true by standing there (placed: the crown brought up into daylight, CL-65).
export type LeadSource = 'route' | 'toward' | 'hidden' | 'taught' | 'beyond' | 'barred' | 'deeper' | 'means' | 'here'
  | 'placed';
// The aim followed, and its next step: one record for every reader, heard (the aim), where the step comes from
// (source) and the step itself (next: the places, people or things it is taken to or done with; kinds: what is bought
// there for it, of whoever sells what a bar wants, and bar: that bar, and where it is; clears: the stretch of the way
// on, shut now, that it is to have open).
export interface AimLead { aim: string; source: LeadSource; next: string[]; kinds?: string[];
  bar?: { thing: string; at: string }; clears?: Cleared }

export class AimLeading {
  // At a1's Mistlake, following the brothers' errand to the old writing, the aim had named only the place the company
  // stood in, and nothing said that the speaking door was the step: the writing is read in the hall beyond it (PB-16b).
  // Worked out once for each world and place (a world is never changed, only replaced), as the glance is drawn again
  // and again (PlayerRevision.once).
  // Read from where the company stands, as the world has it (a Stand, OR-8712), never the page's rows.
  static of(campaign: CampaignView, stand: Stand): AimLead | undefined {
    const def = Undertakings.followed(campaign);
    if (!def) { return undefined; }
    return PlayerRevision.once({ campaign }, `aim-lead|${def.id}|${stand.here}`, () => this.lead(campaign, stand, def));
  }
  // Whether what the aim followed waits on lies here, to be found or learned: here is then the step, and no way out
  // toward what the aim names (in the drain, its letters unfound, the way to the undercroft had been gold, and there
  // the way back to the drain: the first quarter hour's census, 19 November).
  // The page's: at where its screen stands (stand).
  static at(campaign: CampaignView, screen: { place: { id: string } }): AimLead | undefined {
    return this.of(campaign, this.stand(campaign, screen));
  }
  // What the aim followed was led toward from a place, for what is led again to be told by (LedAgain, LeadBears).
  static heading(campaign: CampaignView, here: string): Toward {
    const def = Undertakings.followed(campaign);
    if (!def) { return LeadBears.none; }
    const p = Processes.of(campaign, def), w = p.waitsOn, lead = this.at(campaign, { place: { id: here } });
    const all = [...p.about, ...w.calls.flatMap(c => c.args), ...w.facts, ...w.searched, ...w.learned, ...w.reached,
      ...w.barred.flatMap(b => [b.at, b.thing, ...b.needs]), ...w.teachers, ...w.fetched, ...w.supply.kinds,
      ...w.supply.sold.flatMap(s => [s.thing, ...s.by ? [s.by] : []]), ...w.coin ? ['gold'] : [], ...lead?.next ?? []];
    const { partyIds } = campaign.readout, own = new Set([campaign.playerActor ?? 'party', ...partyIds, 'clock']);
    // One of nobody and nothing but the company (that it has been hired) is known by its name.
    const alone = w.calls.filter(c => c.args.length < 2).map(c => `${c.name}()`);
    return { aim: def.id, to: this.to(campaign, here), terms: new Set([...alone, ...all.filter(id => !own.has(id))]) };
  }
  // The aim's step as it is from here, for one led to it before to be known by.
  static to(campaign: CampaignView, here: string): string {
    const lead = this.at(campaign, { place: { id: here } });
    return lead ? `${lead.source}|${lead.next.join()}` : '';
  }
  // Where the page's screen stands: as the world has it (KnownWays.stand, OR-8712), never read from its rows.
  static stand(campaign: CampaignView, screen: { place: { id: string } }): Stand {
    return KnownWays.stand(campaign, screen.place.id);
  }
  static lies(campaign: CampaignView, stand: Stand): boolean {
    const lead = this.of(campaign, stand);
    return !!lead && ['hidden', 'taught'].includes(lead.source) && lead.next[0] === stand.here;
  }
  // The way its author says the aim is gone to by, while it is still to be taken (see AimRoute.routed): never once the
  // company has been to what the aim is toward, which leads itself. Meggy found in her kitchen, a supper to be had in
  // the square had led there from every door of the town, eight times in a morning, and there to nothing (OR-12375).
  static route(campaign: CampaignView, stand: Stand): AimLead | undefined {
    const def = Undertakings.followed(campaign), t = def && Processes.of(campaign, def).target;
    return t?.routeTo && t.routeTo !== t.actionAt && !this.there(campaign, stand, t)
      && !CompanyRecall.of(campaign).been(CompanyRecall.toward(campaign, t) ?? '')
      ? { aim: def!.id, source: 'route', next: [t.routeTo] } : undefined;
  }
  // Unkept: the aim's lead from a Stand given (the oracle's, scripts/aim-stand-oracle.ts); where a bar is all that is
  // left of it, to what would open that (AimMeans.opener); never where what it waits on past there is itself beyond the
  // company (the road-grant in Porthalen's press, that wants lore: Unread), as a crowbar bought would show it.
  static lead(campaign: CampaignView, stand: Stand, def: Objective): AimLead {
    const step = AimClears.led({ campaign }, stand.here, this.step(campaign, stand, def));
    return Processes.of(campaign, def).waitsOn.barred.length ? step
      : AimMeans.opener(campaign, stand, step, at => this.step(campaign, at, def));
  }
  private static step(campaign: CampaignView, stand: Stand, def: Objective): AimLead {
    const route = this.route(campaign, stand), aim = def.id, { about: named, target } = Processes.of(campaign, def);
    // What it wants first, act by act back, where nothing that would end it can be done yet (AimChain): elsewhere than
    // where it is gone to by its author's word, that is fetched before the way is taken.
    const first = AimChain.lead(PlayerRevision.of(campaign), stand, def);
    if (route && (!first || named.has(first.next[0]!))) { return route; }
    const placed = AimPlaced.of(campaign, def);
    if (placed) { return { aim, source: 'placed', next: [placed.place] }; }
    const waited = AimPlaced.waited(campaign, def);
    if (waited) { return { aim, source: 'placed', next: waited.next }; }
    // What furthers it to be done now only away from the place it names (the wood at the house, the store shut to
    // hands after dark): there (AimWaits.elsewhere).
    const other = AimWaits.elsewhere(campaign, def, named);
    if (other.length) {
      return other.includes(stand.here) ? { aim, source: 'here', next: [stand.here] }
        : { aim, source: 'toward', next: other };
    }
    if (first) { return first; }
    const taught = this.teacher(campaign, stand, aim);
    if (taught) { return taught; }
    // Gone in past the place it names, what it waits on further in is still the step, not the way back out to it (a
    // hold gone into from its porch had led back to the porch).
    const within = this.within(campaign, stand, def);
    // The aim's place shut to the company, and what would open it to be had: that first (AimMeans.unshut, OR-172).
    const unshut = AimMeans.unshut(campaign, stand, def, named);
    // A promise is kept by the deed it names, not with whoever it was made to, who was there to hear it: the way back
    // to them is no step (OR-8125: in Quillet, promised the seven names cast on the bell, Maudlin Greave's cottage had
    // been gold from the inn the company had come from it to, and there nothing bore on the aim).
    if (AimWords.promised(def)) {
      return unshut ?? within ?? AimMeans.lead(campaign, def, named) ?? { aim, source: 'here', next: [stand.here] };
    }
    const among = this.among(campaign, stand, this.addressed(campaign, def, named));
    if (!among && (!this.entered(campaign, stand, named) || this.home(campaign, stand, def, named))) {
      return unshut ?? within ?? this.sought(campaign, stand, def) ?? AimMeans.lead(campaign, def, named)
        ?? { aim, source: 'toward', next: [...named] };
    }
    return unshut ?? within ?? (among ? undefined : this.passed(campaign, stand, def, named))
      ?? this.level(campaign, stand, named, aim) ?? this.ahead(campaign, stand, named, aim)
      ?? this.unreached(campaign, stand, def) ?? SupplySought.lead({ campaign }, stand, def)
      // No room is explored for what only a day will bring (AimWaits.dated), nor past whoever its author says it is
      // toward, come to at last (Garret in the ninth vault's light, whom the gold had gone back out from: OR-11775).
      ?? (AimWaits.dated(campaign, def)
        || AimSought.found(stand, target, CompanyRecall.toward(campaign, target)) ? undefined
        : (among ? undefined : this.toldOf(campaign, stand, named, aim)) ?? this.deeper(campaign, stand, named, aim))
      ?? AimMeans.lead(campaign, def, named)
      ?? { aim, source: 'here', next: [stand.here] };
  }
  // Gone into a site from the place the aim names, with what it waits on lying hidden at that place still: there, by
  // the known way, never the site's rooms (OR-10863: down in the old workings for the sister lost at the air shaft
  // above, unsearched, the lead had said deeper in every room while the gold led back up, and where the two parted, a
  // rune across the way back, the gold went on down).
  private static passed(campaign: CampaignView, stand: Stand, def: Objective, named: ReadonlySet<string>):
    AimLead | undefined {
    const at = new Set(Undertakings.waits(campaign).searched.filter(id => named.has(id) && id !== stand.here));
    const to = at.size ? KnownWays.way(campaign, stand.here, id => at.has(id), { able: true })?.legs.at(-1)?.to
      : undefined;
    return to ? { aim: def.id, source: 'toward', next: [to] } : undefined;
  }
  // Where what it waits on is that the company has been somewhere its words name only by where it lies (the prince's
  // deed "below {home}", the stair under the fallen stones): that place, never here (OR-10378); one in the site it
  // stands in is within's. Not where its author says what it is pursued toward: the spider at the ladder's foot, to be
  // got past, is here, not the gallery above.
  private static unreached(campaign: CampaignView, stand: Stand, def: Objective): AimLead | undefined {
    if (def.toward?.length) { return undefined; }
    const byId = EntityIndex.of(campaign.module.entities).byId, mine = AimSought.site(byId, stand.here);
    const next = Undertakings.waits(campaign).reached.filter(id => id !== stand.here
      && (!mine || AimSought.site(byId, id) !== mine));
    return next.length ? { aim: def.id, source: 'toward', next } : undefined;
  }
  // What the aim waits on to be known seen only where the company cannot read it, and someone it knows of would teach
  // it: the nearest of them by the ways known, their place the step (the steward who reads the grant aloud: at the
  // press, the gold had said a frontier, and two lives stood there 75 and 82 turns, OR-8840).
  private static teacher(campaign: CampaignView, stand: Stand, aim: string): AimLead | undefined {
    const at = new Set(AimAdvances.teachers(campaign));
    if (at.has(stand.here)) { return { aim, source: 'taught', next: [stand.here] }; }
    const to = at.size ? KnownWays.way(campaign, stand.here, id => at.has(id))?.legs.at(-1)?.to : undefined;
    return to ? { aim, source: 'taught', next: [to] } : undefined;
  }
  // In a site a place the aim names is come down to from (the old woods, the stair down between their stones), not at
  // it and not yet been there, with a way known on to it: that way, never the site's rooms not yet seen (OR-2036, the
  // Atlas census: on the old ride, the stones and the stair below them known, the gold had gone into the burners'
  // clearing, and there said the woods were still to be explored).
  // Gone back in for the aim a second time (the owner's play, 1 December: following the gold, the old ride, the fallen
  // stones, the landing and the old woods round and round: the debt's second trip down, every place it names already
  // been, read the aim as here at the woods' edge and lit nothing, and the landing led back out): a place it names that
  // the company has been to, with a known way on, where none is still unseen.
  private static ahead(campaign: CampaignView, stand: Stand, named: ReadonlySet<string>, aim: string):
    AimLead | undefined {
    const recall = CompanyRecall.of(campaign), here = stand.here;
    const onward = [...named].filter(id => id !== here), unbeen = new Set(onward.filter(id => !recall.been(id)));
    if (unbeen.size && KnownWays.way(campaign, here, id => unbeen.has(id))) { return { aim, source: 'toward', next: [...unbeen] }; }
    // Of those been to, only by a way that stays in the site it stands in until it comes there: never back out of it
    // to where it came in from (inside Ironkeep, the town it had set out from is named too; inside the barrow, the
    // stair it was gone into from: from the long passage the way out to the stair had been the aim's, and at the
    // forecourt the way on, round and round: OR-2430).
    const byId = EntityIndex.of(campaign.module.entities).byId, been = new Set(onward),
      site = SiteOutsides.siteOf(byId, here);
    const way = site && been.size ? KnownWays.way(campaign, here, id => been.has(id)) : undefined;
    return way && this.stays(campaign, site!, way.legs) ? { aim, source: 'toward', next: [...been] } : undefined;
  }
  // In a site, not at what it names nor with a way known to it, a place of the site that is gone to it from, told of
  // and not yet been to: before any other room not yet seen. For the lamp under the fallen stones, the stones on the
  // dead man's map, the gold had led from the woods' edge up to an old fold, the nearer of two ways unseen, and from
  // there back down (OR-12606). Never out of the site: it had led out of Ironkeep, the debt still to be paid from it,
  // to a village up the road, and a debtor past the hobs' hold.
  private static toldOf(campaign: CampaignView, stand: Stand, named: ReadonlySet<string>, aim: string):
    AimLead | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, stand.here);
    const joins = this.joins(campaign), recall = CompanyRecall.of(campaign);
    const from = new Set(!site ? [] : [...named].flatMap(id => joins.get(id) ?? [])
      .filter(id => !recall.been(id) && SiteOutsides.siteOf(byId, id) === site));
    const legs = from.size ? KnownWays.way(campaign, stand.here, id => from.has(id))?.legs : undefined;
    return legs && this.stays(campaign, site!, legs) ? { aim, source: 'toward', next: [legs.at(-1)!.to] } : undefined;
  }
  // Whether a way stays in a site until it comes where it goes, or leaves it going down out of the open air: the stair
  // under the fallen stones is declared within the town, not the woods, yet the way down to it is no way back out (the
  // first level led on, as a monk, 1 December: at the stones the gold had lit nothing). Down from the open air into
  // the ground, never by a storey only some rooms declare: the stair's depth of four against the barrow's forecourt,
  // which declares none, had read the way back out of the barrow as down, and the gold went round (OR-2430).
  private static stays(campaign: CampaignView, site: string, legs: { from: string; to: string }[]): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId,
      out = legs.find(l => SiteOutsides.siteOf(byId, l.to) !== site);
    return !!legs.length && (!out || (!this.under(byId, out.from) && this.under(byId, out.to)));
  }
  private static under(byId: Map<string, Entity>, id: string): boolean {
    return byId.get(id)?.space?.shelter === 'underground';
  }
  // Inside a site gone into from a place the aim names (Ironkeep's gate-passage, from the room before its gate): on
  // the aim's ground still, never led back out to the mouth (the gold had gone in and straight out again).
  private static entered(campaign: CampaignView, stand: Stand, named: ReadonlySet<string>): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const site = SiteOutsides.siteOf(byId, stand.here), joins = this.joins(campaign);
    return !!site && [...named].some(n => (joins.get(n) ?? []).some(p => SiteOutsides.siteOf(byId, p) === site));
  }
  // Whether the aim names only places out of the site the company stands in, all been to, and is one come to be held
  // since it last left one of them: they are gone back to, and are no place it came in here from for the aim's sake.
  // For a cup taken up in a vault, to be carried back to the moor above, the gold had led on into the rooms not yet
  // seen (OR-12645). An aim held already as it left is the other thing (the debt, from Ironkeep's gate): its business
  // is here. Never where it names a room of the site too.
  private static home(campaign: CampaignView, stand: Stand, def: Objective, named: ReadonlySet<string>): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, stand.here);
    const recall = CompanyRecall.of(campaign), places = [...named].filter(id => byId.get(id)?.space);
    if (!site || !places.length || places.some(id => SiteOutsides.siteOf(byId, id) === site || !recall.been(id))) {
      return false;
    }
    const { history, playerActor: actor = 'party' } = campaign;
    const left = history.findLastIndex(e => places.some(p => Delta.has(campaign.changed(e), '-', 'at', [actor, p])));
    return left >= 0 && Knowing.newly(campaign, def.when, { about: new Set([actor]), back: new Set(),
      deltas: history.slice(left).map(e => campaign.changed(e)) });
  }
  // At the mouth of a site the aim names whole (Ironkeep, "what is in such places could pay it"), or in it, with
  // nothing known inside that it waits on: the rooms not yet been to (the owner's trust contracts, B: the gold had
  // said "Set out for Ironkeep" and gone out at its gate, saying nothing).
  private static deeper(campaign: CampaignView, stand: Stand, named: ReadonlySet<string>, aim: string):
    AimLead | undefined {
    // The aim names the site, or its mouth (a1's Ironkeep is named by the room before its gate): the way in is to a
    // room within a site, from a place the aim names.
    const byId = EntityIndex.of(campaign.module.entities).byId, recall = CompanyRecall.of(campaign);
    const here = SiteOutsides.siteOf(byId, stand.here), inward = stand.ways.filter(e => {
      const site = SiteOutsides.siteOf(byId, e.to);
      const ours = !!site && (named.has(site) || named.has(stand.here) || site === here) && !RegionIds.wayIn(e.to);
      return ours && !recall.been(e.to);
    });
    // Nothing it waits on is known to lie within, so the rooms are exploration, never gold (the lead's ruling of 13
    // November, PL-23: the debt's gold had walked the hobs' hold into an empty spy-crack); the lead says so, a frontier
    // the page names (AimContinuity), its next the way in, or what bars it (Ironkeep's portcullis).
    const into = this.soundest(campaign, stand, inward);
    const bar = inward.find(e => e.barred)?.bars;
    // What bars the only way in is the step, as any bar is (AT-14: a winch's wheel had been a 'deeper' lead, and the
    // gold went on elsewhere).
    // Tried, and wanting what the company has not got or has not learnt, the rest of the site first (OR-12554): the
    // rods of a lock pushed and listened at, their order unknown, the page had stood at it, a vault open two rooms off.
    if (!into) {
      if (!bar) { return this.unfinished(campaign, stand, aim); }
      const spent = AimMeans.spent(campaign, { thing: bar, at: stand.here });
      return (spent ? this.unfinished(campaign, stand, aim) : undefined) ?? Shut.step(campaign, stand.here, aim, bar);
    }
    // Nor in among dwellers that could end the one who plays while another room of the site is still to be gone to
    // past none: the rest of it first, back through rooms been to. A mage of four hit points and her friend had been
    // led down to the bone hounds with two rooms of the barrow over them unseen; and s4's warrior down the ore pass
    // feet first to his death, the wheel of the cage's shaft beside it not yet looked at (OR-11102; what readies a
    // company, DR-397).
    // Asked only where the rest of it is led otherwise than by that way in: 60 fights and more of a page else, to lead
    // the one room whichever way they came out (OR-13133).
    const lead: AimLead = { aim, source: 'deeper', next: [into.to] }, rest = this.unfinished(campaign, stand, aim, true);
    if (!rest || (rest.source === 'deeper' && !rest.clears && rest.next[0] === into.to)) { return lead; }
    // Nor from within to the way out of it while a room that is none is still to be gone to (OR-12830).
    const out = SiteRest.door({ campaign }, stand.here, into.to);
    // Nor to a room beside this one before one that comes first from wherever in the site it stands (OR-13052); yet
    // past whoever holds a way that it can go by unseen (OR-12515). Shut here by a bar the company can work at, that
    // work is the step: a barricade at an adit's crossing left for the room beside it, a mage had been turned back for
    // what lay behind it from there, and led out and in again, till she fell (OR-13142).
    const other = !into.barred && SiteRest.before({ campaign }, stand.here, into.to, inward.map(w => w.to));
    return out || other || Stranded.dreading(campaign, stand.here, into.to) ? rest : lead;
  }
  // Whether whoever holds a way is one the company can go by unseen, and that could not end it: that way is open to it,
  // before a room it would turn back for (OR-12515).
  private static slipped(campaign: CampaignView, { here }: Stand, { to, guarded }: WayOn): boolean {
    return !!guarded && !Guarded.refused(campaign, here) && Keepers.passed(campaign, to);
  }
  // The ways on from here, those crossed at a risk last where dwellers here would fall on the company: a snare's way is
  // crossed at a risk (the lead's ruling of 19 December), but its handling is an act done in place, and the dwellers
  // fall on a company that lingers, so an open way wins where there is one, even a longer one (the ruling of 19
  // December on the adit's crossing: the gold had said the quieting words over the air shaft among the goblins, where
  // the old stope led on to the pump-room unfought). Where none is open, the way at a risk is still the lead's.
  // And last of all one into a room whose dwellers it reckons could end it (Guarded.hostile).
  // Of the ways that can be gone by the first is led, so that no band is weighed past the first way that will do.
  private static soundest(campaign: CampaignView, stand: Stand, open: readonly WayOn[]): WayOn | undefined {
    const ways = open.filter(e => !e.barred || this.slipped(campaign, stand, e));
    const sure = ways.some(e => e.risk) && Guarded.fallOn(campaign, stand.here) ? ways.filter(e => !e.risk) : [];
    const first = sure.length ? sure : ways;
    return (first.length > 1 ? first.find(e => !Guarded.hostile(campaign, e.to)) : undefined) ?? first[0];
  }
  // Within a site, every way on from here been along, and a room of it still to be gone to past them (rest): its first
  // step there, back through rooms been to, as from anywhere in the site (OR-7363: the robbers' camp a dead end, back
  // in the barrow's forecourt the lead had read the aim as here, and the long passage on to the cross-chamber was never
  // gold). Only inside it: from the stair outside, the way back in had led a lone monk past Lambert, waiting there to
  // be asked along, and in alone (World › The first level led on).
  private static unfinished(campaign: CampaignView, stand: Stand, aim: string,
    held = false): AimLead | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, stand.here);
    const way = site ? SiteRest.way({ campaign }, stand.here, site) : undefined, first = way?.[0];
    const clears = way && AimClears.lead({ campaign }, stand.here, aim, way);
    if (clears) { return clears; }
    // Where the open way on is passed by (held) and its first step is by a way something bars, what bars it (the wheel
    // of a cage's shaft: a mage had been led to its head, out of it, and straight back, the wheel on no row led). So
    // too where the aim waits on being further in (further): come to that head for the bottom of the workings, a
    // warrior was told only that they were still to be explored, the wheel he could work free unled (OR-12841). Never
    // else, a deed at hand coming before the door of a room only still to be seen (OR-10841).
    const bar = held ? stand.ways.find(w => w.to === first && w.barred)?.bars : undefined;
    if (bar) { return Shut.step(campaign, stand.here, aim, bar); }
    return first && SiteOutsides.siteOf(byId, first) === site ? { aim, source: 'deeper', next: [first] } : undefined;
  }
  // What the aim names lying on another level of the site the company is in, and a room of that level known: the way
  // there, barred ways and all, its first room the step (AT-15: from the barrow's cross-chamber, the back-stone seen
  // and the stair down from it, the lead had pointed into a side recess, the first room not visited, and the gold
  // went round between them).
  private static level(campaign: CampaignView, stand: Stand, named: ReadonlySet<string>, aim: string):
    AimLead | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, here = stand.here;
    const mine = AimSought.level(byId, here), site = SiteOutsides.siteOf(byId, here);
    const levels = new Set([...named].flatMap(id => {
      const at = CompanyRecall.where(campaign, id), level = at && AimSought.level(byId, at);
      return level && level !== mine && site && SiteOutsides.siteOf(byId, at) === site ? [level] : [];
    }));
    if (!levels.size) { return undefined; }
    const legs = KnownWays.way(campaign, here, id => levels.has(AimSought.level(byId, id) ?? ''), { barred: true })?.legs;
    const first = legs?.[0]?.to;
    if (!first) { return undefined; }
    // The first way there barred (the stair under the back-stone, its wheel jammed): what bars it is the step.
    const exit = stand.ways.find(e => e.to === first), bar = exit?.barred ? exit.bars : undefined;
    if (bar) { return Shut.step(campaign, stand.here, aim, bar); }
    // The room of it come to been in, and nothing of that level left it can go to (the drowned gallery past the stair's
    // foot, full to its roof): not the step, which had led down to the foot, and from there back up to the rest of the
    // site, in a round.
    const recall = CompanyRecall.of(campaign), about = new Set([...named].map(id => CompanyRecall.where(campaign, id)));
    const open = !recall.been(legs!.at(-1)!.to) || !!KnownWays.first(campaign, here,
      id => levels.has(AimSought.level(byId, id) ?? '') && (!recall.been(id) || about.has(id)), { able: true });
    return open ? { aim, source: 'beyond', next: [first] } : undefined;
  }
  // In the place it is gone to by, at what it is toward (where the company knows it to be: OR-881), or on the way
  // from the one to the other; or gone in by it (AimSought.comeTo).
  static there(campaign: CampaignView, stand: Stand, t: ProcessTarget): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, line = Spatial.ancestry(byId, stand.here);
    const at = CompanyRecall.toward(campaign, t);
    if (AimSought.comeTo(campaign.module, stand, t, at)
      || (at && AimSought.within(byId, stand.here, at, t.routeTo))) { return true; }
    return line.some(e => e.id === t.routeTo || e.id === at) || (!!at && this.between(campaign, t.routeTo!, at)
      .has(stand.here));
  }
  private static sought(campaign: CampaignView, stand: Stand, def: Objective): AimLead | undefined {
    const { target } = Processes.of(campaign, def), known = CompanyRecall.toward(campaign, target);
    const site = AimSought.comeTo(campaign.module, stand, target, known);
    return site ? this.deeper(campaign, stand, new Set([site]), def.id) ?? this.beneath(campaign, stand, site, def.id)
      : undefined;
  }
  // The same under a town, whose rooms lie in no site of their own: the nearest of them not yet been in, by the ways
  // known. The bone-picker of an ossuary sought by the churchyard, the crypt once gone into and come up from, the page
  // at the churchyard had said that it knew no way to them, "Down to the crypt" standing beside it (OR-12838).
  private static beneath(campaign: CampaignView, { here }: Stand, site: string, aim: string): AimLead | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, recall = CompanyRecall.of(campaign);
    const next = this.gone(campaign, here, id => AimSought.site(byId, id) === site && !recall.been(id)
      && !Guarded.dreaded(campaign, id)).at(-1);
    return next ? { aim, source: 'toward', next: [next] } : undefined;
  }
  // What the aim names, and, for someone or something it names that the company has never seen, the place its words
  // say they are in ("the old writing in {hold}": Stakes.addresses): the company is at the aim there (OR-881). Not a
  // room, where what is not seen standing in it is not there ("the dead under {yard}" are on beyond it).
  private static addressed(campaign: CampaignView, def: Objective, named: ReadonlySet<string>):
    ReadonlySet<string> {
    if (![...named].some(id => !CompanyRecall.where(campaign, id))) { return named; }
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const said = Processes.of(campaign, def).words.places.find(id => !named.has(id)
      && byId.get(id)?.space?.kind !== 'room');
    return said ? new Set([...named, said]) : named;
  }
  // Whether the company stands in a place the aim names, or where it knows someone or something it names to be:
  // never where they stand unseen (OR-881).
  private static among(campaign: CampaignView, stand: Stand, named: ReadonlySet<string>): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const places = new Set([...named].flatMap(id => CompanyRecall.where(campaign, id) ?? []));
    return Spatial.ancestry(byId, stand.here).some(e => places.has(e.id));
  }
  // Further into the site the company stands in, or at the door of: the nearest place where what the aim waits on is
  // hidden or to be learned, or, where the first way there is barred, what bars it (its acts are the step).
  private static within(campaign: CampaignView, stand: Stand, def: Objective): AimLead | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, here = stand.here;
    const sites = new Set([here, ...stand.ways.map(e => e.to)].flatMap(id => AimSought.site(byId, id) ?? []));
    const { target, words } = Processes.of(campaign, def), at = CompanyRecall.toward(campaign, target, words.places);
    const apart = AimSought.elsewhere(byId, { here, at, sites });
    const found = [...Undertakings.waits(campaign).searched.map(p => ['hidden', p] as const),
      ...(apart ? [] : AimAdvances.taughtAt(campaign)).map(p => ['taught', p] as const),
      ...Undertakings.waits(campaign).reached.map(p => ['beyond', p] as const)]
      .filter(([, p]) => sites.has(AimSought.site(byId, p) ?? ''));
    // Where it lies here, here is the step (the search of this place), never the next place it lies in: in the drain,
    // its letters unfound, the lead had been the ossuary's, and in the undercroft between them the drain's again (the
    // first quarter hour's census, 19 November).
    const own = found.find(([, p]) => p === here);
    if (own) { return { aim: def.id, source: own[0], next: [here] }; }
    const near = found.map(([source, p]) => ({ source, p, way: this.toward(campaign, here, p) }))
      .filter(x => x.way.length > 1).toSorted((a, b) => a.way.length - b.way.length)[0];
    if (!near) { return undefined; }
    const exit = stand.ways.find(e => e.to === near.way[1]), open = Shut.lead(campaign, def.id, near.way);
    if (open || (exit?.barred && exit.bars)) { return open ?? { aim: def.id, source: 'barred', next: [exit!.bars!] }; }
    // Barred by nothing standing on it, but for want of what the company has not got (Cloudtower's broken stair to the
    // door, wanting climbing or a coil of rope): whoever sells what would open it is the step, where the company knows
    // of one (AimMeans.lead), never the ring-room beyond, which nothing here goes on toward (OR-8980: the gold had said
    // nothing bore on the aim at the tower's foot, and wandered).
    const means = exit?.barred ? AimMeans.lead(campaign, def, Processes.of(campaign, def).about) : undefined;
    return means ?? this.further(campaign, stand, def, near) ?? { aim: def.id, source: near.source, next: [near.p] };
  }
  // To be come to further in than any way it knows goes, with every way on from here been along: the rest of the site
  // first, back through rooms been to (unfinished). For the bottom of the barrow the forecourt had led nothing, two
  // rooms past the long passage unseen, and a company went in and out of it three times (s0, the repetition census).
  // A way into what is beyond the company is no way on: at the black pool, five rooms behind it unseen, nothing was
  // gold and the first of the four was the pit of bones, "more than you can take", where s0's warrior fell (OR-11621).
  // Nor is a way through what could end the company, from however many rooms off: at the cross-chamber, a band at the
  // back-stone past it, nothing had been gold, and in the passage beside it the chamber was, to and fro, the robbers'
  // camp never looked into (s7's thief: OR-12481). Nor is a room beside this one, not yet seen, any less the rest of
  // the site for being next to it: there, the north recess unseen, nothing was gold again (s0's cleric: OR-12558). But
  // where a keeper it has met stands on that way, that is what the aim waits on, and is said (AimAside.guarded).
  // Nor, where no way it knows comes there, is the nearest room not yet seen the way on while that is a fight it could
  // fall in: a side recess so held had left the north recess beside it in no gold, under "still to be explored"
  // (OR-12837).
  private static further(campaign: CampaignView, stand: Stand, def: Objective,
    near: { source: string; p: string; way: string[] }): AimLead | undefined {
    const { here, ways } = stand, recall = CompanyRecall.of(campaign), way = this.way(campaign, here, near.p);
    if (near.source !== 'beyond' || (way.length && !Stranded.shuns(campaign, way))) { return undefined; }
    const rest = this.unfinished(campaign, stand, def.id, true);
    return rest && ((way.length ? !way.some(p => Guarded.keeper(campaign, p))
      : near.way.slice(1).some((to, i) => Stranded.refused(campaign, near.way[i]!, to)))
      || ways.every(w => w.barred || recall.been(w.to) || Stranded.refused(campaign, here, w.to))) ? rest : undefined;
  }
  // The places on the quickest way from one place to another (the first first), or none: by the ways the company
  // knows (KnownWays), with those something bars (what bars the first is the step), never through a room it has not
  // been to nor been told of. Over every way the world joins, the lead had walked rooms not yet come to, toward where
  // something lay hidden, and named the bar of a door it had never seen (AR-21).
  static way(campaign: CampaignView, from: string, to: string): string[] {
    return KnownWays.places(campaign, from, to, { barred: true });
  }
  // The places on the known way to the lead's step, the first first: where the company knows it to be, or, where no way
  // it knows comes there, into the site it is a room of (mouth), or as near as the building or settlement
  // it stands in (the bridge, for its gatehouse, the ward's stair shut); by the way the gold leads by (Guarded.way).
  static along(campaign: CampaignView, lead: AimLead, here: string): string[] {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    // What is left of a site is a way of several rooms, led by its first: the way goes on to the room (OR-11318).
    const inside = lead.source === 'deeper' ? SiteOutsides.siteOf(byId, here) : undefined;
    const rest = inside ? SiteRest.way({ campaign }, here, inside) : undefined;
    if (rest && lead.next.includes(rest[0]!)) { return rest; }
    const step = new Set(lead.next.map(id => CompanyRecall.where(campaign, id) ?? id));
    const sites = new Set([...step].flatMap(id => SiteOutsides.siteOf(byId, id) ?? []));
    const known = this.gone(campaign, here, id => [...step].some(s => KnownWays.within(byId, id, s)));
    if (known.length || sites.has(SiteOutsides.siteOf(byId, here) ?? '')) { return known; }
    if (sites.size) { return this.gone(campaign, here, id => sites.has(SiteOutsides.siteOf(byId, id) ?? '')); }
    for (const whole of [...step].flatMap(id => Spatial.ancestry(byId, id).slice(1))) {
      if (!whole.space || !this.wholes.has(whole.space.kind)) { continue; }
      if (KnownWays.within(byId, here, whole.id)) { return []; }
      const near = this.gone(campaign, here, id => KnownWays.within(byId, id, whole.id));
      if (near.length) { return near; }
    }
    return [];
  }
  private static readonly wholes = new Set<string>(['building', 'settlement']);
  // The places on the way the gold leads by to one place, where the company can go it now; else on the quickest known.
  static led(campaign: CampaignView, from: string, to: string): string[] {
    const open = this.gone(campaign, from, id => id === to);
    return open.length ? open : this.way(campaign, from, to);
  }
  private static gone(campaign: CampaignView, here: string, to: (id: string) => boolean): string[] {
    return Guarded.way(campaign, here, to, { able: true })?.legs.map(l => l.to) ?? [];
  }
  // Toward a place in a site by the ways known: there, where they go there; else as far as they go into that site, to
  // the nearest room of it the company knows of and has not been in (the well-room beyond the hall, from the porch):
  // the room the aim waits on is said, never the way to it through rooms not yet seen. Of those, one with nothing on
  // the way that the company has nothing to open, where there is one (SiteRest.clear): beside a fall of rock that
  // wanted a shovel, the wheel of the shaft one room back to be worked with the bar in hand, s12's cleric had been sent
  // to buy the shovel, and at the way out was led in again to the wheel (OR-12987).
  static toward(campaign: CampaignView, from: string, to: string): string[] {
    const known = this.way(campaign, from, to);
    if (known.length) { return known; }
    const byId = EntityIndex.of(campaign.module.entities).byId, site = AimSought.site(byId, to);
    const recall = CompanyRecall.of(campaign);
    const legs = site ? KnownWays.way(campaign, from, id => AimSought.site(byId, id) === site && !recall.been(id),
      { barred: true })?.legs : undefined;
    const round = legs?.some(l => SiteRest.sealed({ campaign }, l)) && SiteRest.clear({ campaign }, from, site!);
    return legs ? [from, ...round || legs.map(l => l.to)] : [];
  }
  // Where each place's ways go, read once for each world (PlayerRevision.once).
  private static joins(campaign: CampaignView): Map<string, string[]> {
    const w = campaign.world;
    return PlayerRevision.once({ campaign }, 'joins', () => {
      const next = new Map<string, string[]>();
      for (const l of w.related('connects')) { next.set(l.args[1]!, [...next.get(l.args[1]!) ?? [], l.args[2]!]); }
      return next;
    });
  }
  static between(campaign: CampaignView, from: string, to: string): Set<string> {
    return new Set(this.way(campaign, from, to));
  }
  // A room the aim names in a site that no way the company knows reaches yet, from outside that site: the first step
  // toward where the company knows the site is gone into (by a way open now, where there is one), so that the gold
  // goes there and in; a step, since a place more than two legs off is not walked toward from inside the woods
  // (Glance's leading). Following the jar of day in the embalmers' room (the halls below the passage-grave not yet
  // found), or a tally-hand's stick in a chamber of the passage-grave not yet walked, nothing had been gold anywhere
  // in the town or the woods, though the stair under the fallen stones was known and been down (the owner,
  // 3 December: "the quests both petered out and I'm just wandering around town with nothing to do").
  // Or, where no way it knows comes to the aim's place nor into its site, the first step it was told (told).
  static mouth(campaign: CampaignView, stand: Stand, named: ReadonlySet<string>): string | undefined {
    const lead = this.of(campaign, stand);
    return this.known(campaign, stand, named)
      ?? (lead?.source === 'toward' ? this.told(campaign, stand.here, lead.next) : undefined);
  }
  private static known(campaign: CampaignView, stand: Stand, named: ReadonlySet<string>): string | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, here = stand.here;
    const mine = SiteOutsides.siteOf(byId, here);
    const rooms = new Set([...named].filter(id => byId.get(id)?.space?.kind === 'room'
      && !!SiteOutsides.siteOf(byId, id) && SiteOutsides.siteOf(byId, id) !== mine));
    const sites = new Set([...rooms].map(id => SiteOutsides.siteOf(byId, id)!));
    if (!sites.size || KnownWays.first(campaign, here, id => rooms.has(id))) { return undefined; }
    // Into it by a way the company knows (the stair's way into the barrow, seen from the stair), never by one the
    // world joins and the company has not found (a crawl from a cave not yet gone into).
    return KnownWays.first(campaign, here, this.into.bind(this, byId, sites), { able: true })
      ?? KnownWays.first(campaign, here, this.into.bind(this, byId, sites));
  }
  private static into(byId: Map<string, Entity>, sites: Set<string>, id: string): boolean {
    return sites.has(SiteOutsides.siteOf(byId, id) ?? '');
  }
  // Where the lead's step lies: where the company knows it to be, else where the aim's words say it is found
  // (CompanySenses.toldAt), else the first place they name, never seen ("Tell the reeve at {town}": Stakes.addresses).
  static lying(campaign: CampaignView, lead: AimLead): string[] {
    const aim = Undertakings.held(campaign).find(o => o.id === lead.aim);
    const said = aim && Processes.of(campaign, aim).words.places[0];
    return lead.next.map(id => CompanyRecall.where(campaign, id)
      ?? (aim && CompanySenses.toldAt(campaign, aim, id)) ?? said ?? id);
  }
  // The way toward a place the aim followed names that no way the company knows comes to (OR-10378): whoever told of
  // the place told how it is gone to, and the company finds each stretch of it as it comes to it. Work taken in the
  // barrow's back-stone, the stair under the fallen stones not yet been down, had led nowhere: at every place above
  // ground the page said that nothing bore on the aim, in five lives of twenty, about forty turns of eighty in each.
  // Told one step at a time, never the whole way (KnownWays.told), nor off the hex, which is the map's.
  // The first step, by the ways the company knows, toward the nearest place on the way there that it has not been to;
  // none where a way it knows goes there, or into the site it lies in (AimLeading.mouth), or in that site already.
  // Of the places themselves alone: where someone it names keeps, only their words told ("at Reedbridge"), is led
  // toward only by a journey the company knows (AimRoute.holding; the knowledge boundary, OR-880).
  static told(campaign: CampaignView, here: string, named: readonly string[]): string | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, places = named.filter(id => byId.get(id)?.space);
    // Read once for each of the player's revisions (the glance, the lead and what is spent each ask it).
    return PlayerRevision.of(campaign).reading(`aim told|${here}|${places.join(',')}`, () => {
      for (const place of places) {
        // Never on from where something warned it off, if there is another way (OR-12553).
        const next = this.unknown(campaign, here, place)
          ? KnownWays.told(campaign, place, KeptOff.keeps({ campaign }))?.to : undefined;
        const [on, ...more] = next ? KnownWays.stand(campaign, here).ways : [];
        // By the one way out of here, where no way known goes there (OR-11798).
        const step = next && (KnownWays.first(campaign, here, id => id === next, { able: true })
          ?? (more.length || on?.barred ? undefined : on?.to));
        if (step) { return step; }
      }
      return undefined;
    });
  }
  // Whether a place is one no way the company knows from here comes to, nor into the site it lies in.
  static unknown(campaign: CampaignView, here: string, place: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, space = byId.get(place)?.space;
    if (!['room', 'site', 'level', 'building', 'settlement'].includes(space?.kind ?? '') || place === here) { return false; }
    const site = SiteOutsides.siteOf(byId, place), mine = SiteOutsides.siteOf(byId, here);
    if ((site && site === mine) || Passages.leaves(campaign.module, here, [place])) { return false; }
    return !KnownWays.way(campaign, here, id => KnownWays.within(byId, id, place)
      || (!!site && SiteOutsides.siteOf(byId, id) === site), { barred: true });
  }
}
