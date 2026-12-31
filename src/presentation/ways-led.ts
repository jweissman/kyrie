import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import { RegionIds } from '../region-ids';
import type { Reading } from './affordances';
import { AimAnswer } from './aim-answer';
import { AimLeading } from './aim-lead';
import { AimLeads } from './aim-leads';
import { AimRoute } from './aim-route';
import { AimStride } from './aim-stride';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import type { GlancePage } from './glance-page';
import type { Glance as View } from './glance-types';
import { Guarded } from './guarded';
import { Headings } from './headings';
import { HomeTown } from './home-town';
import { Itineraries } from './itinerary';
import { KnownWays } from './known-ways';
import { LandModel } from './land-model';
import { LeadsOn } from './leads-on';
import type { Screen } from './screen-types';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { Undertakings } from './undertakings';
import { VisitedPlaces } from './visited-places';
import { WayPast } from './way-past';

type At = Pick<GlancePage, 'campaign' | 'screen'>;
// What the aim followed names (AimPlaces), what the others held do, and what of the places here has nothing more for
// the company.
export interface Aims { named: Set<string>; held: Set<string>; idle: Set<string> }
// Which ways out of here lead somewhere, and to what (GlanceReading): toward the aims, into a site and on through it,
// back out where there is nothing left in it. Read over the ways the company knows; whether one is led is the leads'.
export class WaysLed {
  // The ways toward the aims, and into a site: no step across the country toward an aim while there is a way into a
  // site here (the barrow's door beside the company, and the page had led with the map "toward your aim").
  static of(at: At, aims: Aims): Pick<Reading, 'toward' | 'inward' | 'within' | 'on' | 'legs'> {
    const { campaign, screen } = at;
    const inward = this.inward(at), sought = this.sought(at);
    const within = AimLeads.within(campaign, screen, aims.named);
    // Where what the aim waits on is hidden elsewhere and the way there is known, that way is the aim's, and no other.
    const toward = sought ? new Map([[sought, 'toward' as const]]) : this.toward(at, aims);
    AimRoute.join(campaign, screen, toward, { open: !sought, within: !!within });
    if (inward.size) {
      for (const [id] of toward) { if (screen.exits.find(e => e.id === id)?.bearing) { toward.delete(id); } }
    }
    // Where every way goes somewhere been, the one that leads on to the unseen (OR-1502).
    const on = LeadsOn.of(campaign, screen, { ways: this.unseen, named: aims.named, inward });
    // And no way back out of a site beside it (OR-8094: at the fallen stones the way out up the ride had gone round to
    // the green, which led back down to them toward the workings unseen).
    // Nor the first step of a walk led on past it (`~`): one thread, the walk's (OR-11318).
    for (const id of on.on?.size ? [...inward] : []) { if (!on.on!.has(id.slice(1)) && '~^'.includes(id[0]!)) { inward.delete(id); } }
    // And the way to each place the company was told of and has not been (LeadsOn.told, OR-10202): the words said it
    // is there, so the way there leads on.
    const told = LeadsOn.told(campaign, screen);
    return { toward, inward, within, ...on.legs ? { legs: on.legs } : {},
      ...on.on || told.size ? { on: new Map([...told, ...on.on ?? []]) } : {} };
  }
  private static unseen(campaign: At['campaign'], from: string): string[] {
    return KnownWays.unseen(campaign, from, id => Guarded.warded(campaign, id));
  }
  // The way from here toward a place an aim names (the first leg of the known way there), for the first two places the
  // aims name: when it lies in the same settlement or site, or two legs away at most. Found over the known ways (see
  // Itineraries.graph), the fewest legs first, never further afield than that. Where the aim shown names the place the
  // company stands in, no way is pointed off toward another aim held: what that aim asks is here (at the bridge the
  // father went out by, the ruts off the road, not the road to the hobs' hold: OWN-28).
  private static toward({ campaign, screen }: At, aims: Aims): Reading['toward'] {
    const out = new Map<string, 'toward' | 'held'>(), byId = EntityIndex.of(campaign.module.entities).byId;
    const here = screen.place.id, around = new Set(Spatial.ancestry(byId, here).map(e => e.id));
    const area = [...screen.path].reverse().find(p => ['settlement', 'site'].includes(p.kind))?.id;
    const held = aims.named.has(here) ? [] : [...aims.held];
    // Nor, from there, back to a place it names that the company has been (the rat-runs the run is in, not the
    // corn-store above them).
    const been = new Set(aims.named.has(here) ? screen.map.filter(p => p.visited).map(p => p.id) : []);
    // Nor a step toward a place the aim names while a way or a walk about the town goes straight to one it names: the
    // walk to the churchyard is the way to the crypt under it. From the shrine at Karir the page had led to the
    // landing, the first leg of the way round to the crypt, and at the landing nothing (the playtest of 7 November).
    const direct = new Set(AimRoute.direct(screen));
    const straight = [...aims.named].some(id => direct.has(id) && id !== here && !around.has(id) && !aims.idle.has(id));
    // Someone the aim names is gone to where the company has seen them (the merchant owed word of the nest, from the
    // nest: nothing had led back up toward him, round 7); never where it has not been, nor where they went (OR-880).
    const seen = new Set(screen.map.filter(p => p.visited).map(p => p.id)), named = CompanyRecall
      .placed(campaign, screen, aims.named).filter(id => byId.get(id)?.space && (seen.has(id) || aims.named.has(id)));
    const places = [...straight ? [] : named.map(id => [id, 'toward'] as const),
      ...held.map(id => [id, 'held'] as const)]
      .filter(([id]) => byId.get(id)?.space && !around.has(id) && !been.has(id) && !aims.idle.has(id)
        && !direct.has(id))
      // A room to stand in before the area round it: an aim at Gaudumport's far end names the site too, and the way
      // in, once the speaking door was open, had not been led with (OWN-57's play).
      // The aim followed's before another's: two at most are walked toward, and a held aim's room had crowded out the
      // churchyard the followed aim is gone to by (the owner's play of 11 November).
      .sort((a, b) => Number(a[1] === 'held') - Number(b[1] === 'held')
        || Number(byId.get(b[0])?.space?.kind === 'room') - Number(byId.get(a[0])?.space?.kind === 'room'))
      .slice(0, 2);
    for (const [id, why] of places) {
      const near = !!area && Spatial.ancestry(byId, id).some(e => e.id === area);
      // By a way the company can take now, if any (OR-411: not toward the crypt's stair, barred and dark, and back).
      const over = { here, id, byId, ...near ? { area } : {} };
      const first = this.leading(campaign, { ...over, able: true }) ?? this.leading(campaign, over);
      // No known way to it, but a way from here into the site it is in: that (the far end of a hold not yet walked,
      // through its door just opened). Within the site already, a way on into it not yet taken, never one back: in
      // Porthalen Hall, toward the muniment room no known way reached, the forecourt had led to the great hall and the
      // great hall back to the forecourt, fifty times on the first quarter hour's walk (OR-171).
      const site = Spatial.ancestry(byId, id).find(e => e.space?.kind === 'site')?.id, inside = !!site && around.has(site);
      // Where no way to it is known yet, the heart of the town's quarter it stands in: from Tuck's yard, the landing
      // the inn stands on had been led only as somewhere not yet been, not as the way toward the aim (Mission 20).
      const to = first ?? (near && id !== here ? screen.quarters?.find(q => q.places.includes(id))?.heart : undefined);
      const exit = to && to !== here ? screen.exits.find(e => e.destination.id === to)
        : site ? screen.exits.find(e => Spatial.ancestry(byId, e.destination.id).some(a => a.id === site) && !e.blocked
          && !(inside && e.visited))
          : undefined;
      // Or the walk about the town that goes there.
      const walk = !exit && to && screen.around?.some(d => d.id === to) ? `travel:${to}` : undefined;
      const way = exit?.id ?? walk;
      if (way && !out.has(way)) { out.set(way, why); }
    }
    // No known way toward the aim shown, nor a journey to it: in the open country, the step that goes nearest it
    // (REV-08).
    const aim = places.find(([, why]) => why === 'toward')?.[0];
    const journey = (screen.destinations ?? []).some(d => aim && Itineraries.within(byId, aim, d.id));
    const step = aim && !journey && ![...out.values()].includes('toward') && LandModel.tract.test(here)
      ? Headings.toward(campaign.module, { path: screen.path, here, exits: screen.exits }, { id: aim, entities: byId })
      : undefined;
    const on = step ?? (![...out.values()].includes('toward') ? AimRoute.door(campaign, screen, aims.named) : undefined);
    if (on && !out.has(on)) { out.set(on, 'toward'); }
    return out;
  }
  // The first way toward the nearest place where something the aim waits on lies hidden (ProcessWaits.searched), from
  // anywhere but there, by the ways the world joins: a site's way back out included, which is otherwise never led.
  // Or a place it waits on having been in, by the ways known (a side room of a hold gone into, its well-room still to
  // come to, had led nowhere: PB-16, EX-03).
  private static sought({ campaign, screen }: At): string | undefined {
    const here = screen.place.id, { searched, reached } = Undertakings.waits(campaign);
    const places = [...searched, ...reached].filter(p => p !== here);
    if (!places.length || searched.includes(here)) { return undefined; }
    // The nearest by the known ways (KnownWays), its first step by a way open now (the bailey's breach down to the door
    // is barred).
    const open = new Map(screen.exits.filter(e => !e.blocked).map(e => [e.destination.id, e.id]));
    const first = Guarded.step(campaign, here, id => places.includes(id), { first: new Set(open.keys()) });
    return first && open.get(first);
  }
  // The ways into a site (a barrow, a cave, a ruin) not yet taken, or further into the one the company is in, by the
  // world's own nesting of its places, never by their names: from its outside its way in, from each room the rooms
  // beyond. Not out of one site into another. In a town, only a way straight into a site (the cellar under it), not
  // out to the ground a site stands in: the landing at Thornhaven had led a newcomer out to Lapisrecs' mound, "further
  // in", where its mummy waits (register M19-233; Mission 20).
  // From an adventure's way in within the hex, the way on into it is one (RegionIds.into, OR-8125): led by the town's
  // word to the vale of the Wray, a life had found there no way on that had a reason to lead, and gone back out. The
  // wild its way in lies in is a site of its own, and out of one site into another nothing else is led.
  private static inward(at: At): Set<string> {
    const { campaign, screen } = at;
    const byId = EntityIndex.of(campaign.module.entities).byId, here = SiteOutsides.siteOf(byId, screen.place.id);
    const town = screen.path.some(p => p.kind === 'settlement');
    const into = [here, RegionIds.door(screen.place.id)], inward = new Set(screen.exits.filter(e => {
      const there = !e.visited && !e.blocked
        && SiteOutsides.entered({ world: campaign.world, byId, from: screen.place.id, town }, e.destination);
      // Nor into a room whose dwellers would fall on the company and could end it, as onward leads past none (Guarded,
      // OR-412): further in, the debt's lone warrior had been led up to the hobs' high ledge, its Gaffer grave and able
      // to end her, and died there when the dice went against her (OR-6803).
      return there && (!here || into.includes(there)) && e.destination.id !== screen.place.id
        && !CompanySenses.heardOnly(campaign, e.destination.id)
        && !Guarded.hostile(campaign, e.destination.id) && !Guarded.warded(campaign, e.destination.id);
    }).map(e => e.id));
    return inward.size || !here ? inward : this.onward(at, here);
  }
  // From a room of a site with no way on from it not yet taken (a side recess), the way toward the nearest room of
  // the site known of and not yet entered, by the known ways: the rest of the site, not the way out of it; none it
  // reckons beyond it, nor past them (SiteRest).
  private static onward(at: At, site: string): Set<string> {
    const { campaign, screen } = at, first = SiteRest.first({ campaign }, screen.place.id, site);
    const exit = first && screen.exits.find(e => e.destination.id === first && !e.blocked);
    return exit ? new Set([`~${exit.id}`]) : this.outward(at, site);
  }
  // Nothing in it left to go into: the way back out of it, toward the town where the way there is known (as Aim
  // Continuity.townward), else the nearest place outside it (the hobs' hold walked to its last room, and the page had
  // led with nothing at all: Mission 20's honest play; OR-8094: the root cellar's way out down the seam to the stair).
  private static outward({ campaign, screen }: At, site: string): Set<string> {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const first = WayPast.first(campaign, screen.place.id, HomeTown.rooms(campaign))
      ?? WayPast.first(campaign, screen.place.id, id => SiteOutsides.siteOf(byId, id) !== site);
    const exit = first && screen.exits.find(e => e.destination.id === first && !e.blocked);
    return new Set(exit ? [`^${exit.id}`] : []);
  }
  // The first place on the way out of the site the company is in, by a way open now; none outside a site.
  static outOf({ campaign, screen }: At): string | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, screen.place.id);
    if (!site) { return undefined; }
    const first = WayPast.first(campaign, screen.place.id, id => SiteOutsides.siteOf(byId, id) !== site);
    return first && screen.exits.some(e => e.destination.id === first && !e.blocked) ? first : undefined;
  }
  // Whether the room of a site the company came from is a dead end, another way open from here: every way on from it,
  // but by here, comes only to rooms of the site it has been to (OR-12420). Warned off in a keep's hall, its gate shut
  // for the night, kite's cleric was led back into the chapel, whose one other way goes down to the crypt, and out into
  // the hall again.
  static dead({ campaign, screen }: At, came: string): boolean {
    const here = screen.place.id, { byId } = EntityIndex.of(campaign.module.entities);
    const site = SiteOutsides.siteOf(byId, here), been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    if (!site || !screen.exits.some(e => !e.blocked && e.destination.id !== came)) { return false; }
    return [came, ...KnownWays.tree(campaign, came, { barred: true, but: new Set([here]) }).order]
      .every(id => been.has(id) && SiteOutsides.siteOf(byId, id) === site);
  }
  // The first place on the way to a place: within the area when it lies in it, two legs away at most when not; by the
  // known ways (KnownWays), the quickest first, or only those the company can take now (able).
  private static leading(campaign: At['campaign'],
    at: { here: string; id: string; byId: Map<string, Entity>; area?: string; able?: boolean }): string | undefined {
    return Guarded.step(campaign, at.here, id => Itineraries.within(at.byId, id, at.id),
      { ...at.area ? { area: at.area } : { legs: 2 }, ...at.able ? { able: true } : {} });
  }
  // Every choice that goes where the aims name: the ways, the walks about the town, the journeys known; those of the
  // aim followed first, and said apart (following), so that the page's "your aim" is that aim's and no other's. In
  // Karir's chandlery, following the crypt, the corn-store of another aim had stood alone as "your aim", the
  // churchyard's walk folded into its quarter (the fresh playtest of 7 November).
  // And the aim followed's next step, and where it was learned (US-07).
  // Where the aim's step is help (its fight beyond the company: AimContinuity.helped), the help alone is gold, never
  // the ways on toward the fight as well: from the woods' edge, following the spider in the pump-room, the way back
  // to Thamior at the inn had been gold and the way on into the woods gold beside it, and the owner went round
  // (OR-7700). Nor where the page's step is to take up another aim, or one again (AimMeanwhile, AimAgain): that alone.
  // Nor where it says, as a need, that the aim waits: told at the stones that the burned men were beyond her, and to
  // look for hands at home, s0's cleric had the way back in to them gold, and went in and out nine times (OR-12503).
  // Whatever the page leads to meanwhile (a stop of the aim's, held): with the way home gold, for hands enough to face
  // a she-bear, the way in to her was gold beside it (OR-12516). And whatever row the need itself is gold on: with two
  // of four down, a room "beyond you" had been lit in gold beside the way up to a healer (OR-13093).
  // Nor a way to one end of a story where it may come to another (AimAnswer.open, OR-13863).
  static aimed({ campaign, screen, reading: r, helped, leads: { stop } }: GlancePage, continuance?: View['continuance']):
    Pick<View, 'aimed' | 'following' | 'lead' | 'continuance'> {
    const byId = EntityIndex.of(campaign.module.entities).byId, lead = AimLeading.at(campaign, screen);
    const turning = !!continuance && 'witness' in continuance && continuance.witness.startsWith('follow:');
    const waits = !!continuance?.need && (['frontier', 'gilded'].includes(continuance.kind) || !!stop?.held);
    const forked = continuance?.kind === 'frontier' && AimAnswer.open(continuance.said);
    const following = helped || turning || waits || forked ? [] : AimStride.past(screen, continuance, this.going({ screen, r, byId }, r.named, 'toward'));
    const aimed = [...new Set([...following, ...this.going({ screen, r, byId }, r.held, 'held')])];
    return { aimed, ...following.length ? { following } : {}, ...lead ? { lead } : {},
      ...continuance ? { continuance } : {} };
  }
  // The ways and journeys to the places some aims name, and the ways toward them.
  private static going(at: { screen: Screen; r: Reading; byId: Map<string, Entity> }, aims: Set<string>,
    why: 'toward' | 'held'): string[] {
    const { screen, r, byId } = at;
    const journeys = [...screen.destinations ?? [], ...screen.around ?? [], ...screen.roads ?? []];
    // A journey to a town or a site the aim is in goes toward it (to Elmham, for Naillil at Elmham).
    return [...screen.exits.filter(e => aims.has(e.destination.id) || r.toward.get(e.id) === why).map(e => e.id),
      ...journeys.filter(d => aims.has(d.id) || [...aims].some(id => Itineraries.within(byId, id, d.id)))
        .map(d => `travel:${d.id}`)];
  }
}
