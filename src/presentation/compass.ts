import type { CampaignView } from '../campaign-view';
import { ObservationText } from 'kyr-lang';
import { Itineraries } from './itinerary';
import { KnownWays } from './known-ways';
import type { Screen } from './screen-types';
import { ContestedOpening, type WayInfo } from '../process';
import type { Glance, Route } from './glance-types';
import { Offers, type Offered } from './offer';
import { Typography } from './typography';
import { DoableJourneys } from './doable-journeys';
import { HeldActs } from './held-acts';
import { Engaged } from './engaged';
import { Homeward } from './homeward';

// Where the company can go next, and how it leaves, inside an enclosed place (a building, a site, under the ground, a
// ship): the owner, 14 November (CN-02, CN-03). Inside a building the world map had opened, with a confusing Back and
// no way to the other places about; the compass answers from the known ways alone, never across the country.
// out: the route to the nearest place outside, as the ways in order, the time, and what bars it if anything;
// next: the nearest known place worth going inside, as the glance reads what is worth doing (its places lens), or none;
// exhausted: nothing known is left inside (no thing, person or way within that the glance leads with). What is not yet
// explored is not proven empty: a way not yet taken is a place worth going.
// A route is followed as the map's travel is (travel:<place>): leg by leg, through the world's own interruptions.
// The way out is offered as any act is, a row of the engine's own offer (OR-188, the owner, 24 November: the page had
// drawn it as a row of its own making, an arrow where the indicator stands, beside the menu and not of it).
export class Compass {
  static of(campaign: CampaignView, screen: Screen, glance: Pick<Glance, 'lenses' | 'offer' | 'acts' | 'continuance'
    | 'owed'>):
    Pick<Glance, 'enclosed' | 'compass' | 'offer'> {
    const here = screen.place.id;
    if (!campaign.running) { return {}; }
    if (!Itineraries.enclosed(campaign, here)) { return this.home(campaign, screen, glance); }
    const out = this.out(campaign, screen), next = this.next(campaign, screen, glance);
    // Something left is what the glance leads with for a reason, not a lens's own acts filling it (why 'present').
    const left = [...glance.lenses.things.promoted, ...glance.lenses.people.promoted].some(a => a.why !== 'present');
    // In the dark nothing is seen, and so nothing is known to be left or not: not exhausted.
    // In an opening held against the company the way out is what it is there to win: no one act walks it out past its
    // rooms, in the place of what is to be done in them (OR-11082).
    const offer = ContestedOpening.holds(campaign) || this.onward(screen, glance.offer, out) ? glance.offer
      : this.offered(glance.offer, out, !Itineraries.house(campaign, here) && !glance.owed,
        HeldActs.risk(glance)?.choice);
    return { enclosed: true, compass: { ...out ? { out } : {}, ...next ? { next } : {},
      exhausted: !screen.dark && !next && !left }, ...offer ? { offer } : {} };
  }
  // And in the country about the town it goes home to, the way back there, in the same place. Out by the gate with no
  // aim followed, the one way in had been worded as the aim's, and no row was the way home (OR-12251).
  private static home(campaign: CampaignView, screen: Screen,
    { offer, ...led }: Pick<Glance, 'offer' | 'acts' | 'continuance'>): Pick<Glance, 'offer'> {
    const home = Engaged.holds(screen) || ContestedOpening.holds(campaign) ? undefined : Homeward.about(campaign);
    const out = home && this.route(campaign, home.to);
    const said = out && !this.onward(screen, offer, out) && this.offered(offer, { ...out, said: `Back to ${home.town}` }, true, HeldActs.risk(led)?.choice);
    return said ? { offer: said } : {};
  }
  // The offer with the way out the last of the four, where it is open and not among them already: in a site or under
  // the ground the way out is always in sight (as the compass's own rows had made room for it beside the four), what
  // it takes the place of the first of the rest; in a house of a town (its way out its door) only where the four have
  // room, never put before an act led with for a reason (CL-25: a way led with for being untaken). Offered among the
  // rest already, it is moved up, not offered twice. A way out something bars offers nothing; what bars it is said.
  // Nor over the answers to somebody dying here (Glance.owed), which leave one row to the ways.
  // keep: the row that the page's own need names, the aim's way at a risk, which gives its place to no way out: the
  // last of the four, it had been the one displaced (OR-12531).
  static offered(offer: Glance['offer'], out?: Route, displace = true, keep?: string): Glance['offer'] {
    const command = out?.command;
    if (!offer || !out || !command || out.barred) { return offer; }
    // A way among the four that goes there already is the way out (Up to the old drift's mouth): no journey there
    // beside it (Out to the old drift's mouth, which the page drew as a second of the four: OR-462's one act, one row).
    if (offer.primary.some(o => this.is(o, command) || this.reaches(o, command))) { return offer; }
    if (!displace && offer.primary.length >= Offers.four) { return offer; }
    const row: Offered = { ...offer.rest.find(o => this.is(o, command) || this.reaches(o, command)) ?? {
      choice: command, command, label: out.said ?? `Out to ${Typography.plain(out.name)}`, type: 'journey', aspects: [], marks: [],
      ...out.minutes ? { minutes: out.minutes } : {} }, ...displace ? { leaves: true } : {} };
    const full = offer.primary.length >= Offers.four, last = full && offer.primary.findLast(o => o.choice !== keep);
    return { primary: [...offer.primary.filter(o => o !== last), row],
      rest: [...last ? [last] : [], ...offer.rest.filter(o => o.choice !== row.choice && !this.is(o, command))] };
  }
  // Whether the aim's own walk, led with, goes there and on (Onward): the two are one way out.
  private static onward(screen: Screen, offer: Glance['offer'], out?: Route): boolean {
    const by = new Set(out && screen.around?.filter(d => d.aim && d.stops?.includes(out.to)).map(d => `travel:${d.id}`));
    return !!offer?.primary.some(o => by.has(o.choice));
  }
  private static is(o: Offered, command: string): boolean { return o.choice === command || o.command === command; }
  private static reaches(o: Offered, command: string): boolean {
    const to = DoableJourneys.step(o);
    return !!to && command === `travel:${to}`;
  }
  // The nearest place not enclosed, by the known ways, and the route there; where none is open, by the ways something
  // bars too, and what bars the first of them (the crypt's stone door, locked, between the ossuary and the churchyard).
  private static out(campaign: CampaignView, screen: Screen): Route | undefined {
    const open = this.nearest(campaign, screen.place.id, false);
    if (open) { return this.route(campaign, open.to); }
    const shut = this.nearest(campaign, screen.place.id, true);
    const bar = shut?.ways.find(w => w.status === 'blocked');
    if (!shut || !bar) { return undefined; }
    return { to: shut.to, name: ObservationText.label(campaign.world, shut.to), ways: shut.ways.map(w => w.name),
      minutes: 0, barred: bar.reason ?? bar.name };
  }
  // By the one way-finder (KnownWays), the ways as the graph searched has them (their status and what bars them).
  private static nearest(campaign: CampaignView, here: string, barred: boolean):
    { to: string; ways: WayInfo[] } | undefined {
    const legs = KnownWays.way(campaign, here, id => !Itineraries.enclosed(campaign, id), { barred })?.legs;
    const graph = Itineraries.graph(campaign, false, false, barred);
    return legs?.length ? { to: legs.at(-1)!.to, ways: legs.map(l => (graph.get(l.from) ?? [])
      .find(w => w.passage === l.passage && w.to === l.to)!) } : undefined;
  }
  private static route(campaign: CampaignView, to: string): Route | undefined {
    const plan = Itineraries.plan(campaign, to);
    if (!plan) { return undefined; }
    const graph = Itineraries.graph(campaign);
    const hard = plan.legs.flatMap(l => (graph.get(l.from) ?? []).filter(w => w.passage === l.passage && w.to === l.to
      && w.status !== 'open')).find(w => w.reason);
    return { to, name: ObservationText.label(campaign.world, to), ways: plan.legs.map(l => l.way),
      minutes: plan.minutes, command: `travel:${to}`, ...hard ? { barred: hard.reason! } : {},
      ...Itineraries.secured(campaign, plan) ? { secured: true as const } : {} };
  }
  private static readonly aimed = ['advance', 'named', 'toward', 'about', 'bound', 'kin'];
  // The first way the glance's places lens leads with that goes further in (not back out), and where it comes to.
  private static next(campaign: CampaignView, screen: Screen, glance: Pick<Glance, 'lenses'>): Route | undefined {
    for (const a of glance.lenses.places.promoted) {
      if (['retreat', 'way'].includes(a.why)) { continue; }
      const exit = screen.exits.find(e => e.id === a.exit || e.id === a.choice);
      const to = exit?.destination.id;
      // A room been to is worth going back to only for the aim followed: from the cellar, "Up to the hall" had been
      // the next place with nothing left in the hall.
      if (!exit || !to || !Itineraries.enclosed(campaign, to)) { continue; }
      if (exit.visited && !this.aimed.includes(a.why)) { continue; }
      const minutes = exit.acts.find(x => x.command)?.minutes ?? 0;
      return { to, name: exit.destination.name, ways: [exit.name], minutes,
        ...a.command ? { command: a.command } : {} };
    }
    return undefined;
  }
}
