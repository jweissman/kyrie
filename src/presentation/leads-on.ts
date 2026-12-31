import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import { type Operator, EntityIndex, Spatial } from 'kyr-lang';
import { Acts, WayBars } from '../process';
import { Passages } from './passages';
import { Threshold } from './threshold';
import { SiteRest } from './site-rest';
import { SiteOutsides } from './site-outsides';
import { Guarded } from './guarded';
import { VisitedPlaces } from './visited-places';
import { CompanySenses } from './company-senses';
import { CompanyLight } from './company-light';
import { Stranded } from './stranded';
import { WaysOfAim } from './ways-of-aim';
import type { CompanyRecall } from './company-recall';
import { Engaged } from './engaged';
import type { Glance } from './glance-types';
import { PlayerRevision } from './player-revision';
import { Itineraries } from './itinerary';
import { KnownWays } from './known-ways';

// A visited way that leads on to the unseen (OR-1502): where every way about the place goes somewhere been, the one row
// toward the nearest place of the hex the company knows of and has not been to, by the ways it knows and can take
// (KnownWays.unseen: its places, the first first). At the shrine with the woods' edge walked, "To the edge of the old
// woods" leads on to the ride; from the store, the way back to the green does, where the green is the way. Inferred
// from the ways and where the company has been, never declared by an author. In a site too, from a dead-end recess
// (Glance.inward's way back toward the rest of it, unmarked for being been along: PB-24); in the dark too, where the
// light to hand leads first and the way is known. Never out of what the aim is about (Threshold.leaving), nor the way
// up toward the light with none to hand (Affordances: retreat), each a retreat drawn plain (test/small/frontier).
// Keyed by the row's choice: an exit's id, or `travel:` and the place for a walk about the town; each with what it
// leads on to, in words, and how many legs off it is.
export class LeadsOn {
  // ways: the way-finder's (KnownWays.unseen); named: what the aim names; inward: Glance.inward's, where a way into a
  // site not yet taken is worth a look already.
  static of(campaign: CampaignView, screen: Screen, at: { ways: (c: CampaignView, from: string) => string[];
    named: Set<string>; inward: Set<string> }): { on?: Map<string, string>; legs?: Record<string, number> } {
    if ([...at.inward].some(id => !/^[~^]/.test(id))) { return {}; }
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    // Any way open here but into the next hex: out of a town to the woods beside it too.
    const exits = screen.exits.filter(e => !e.crosses && !e.blocked), around = screen.around ?? [];
    // A way about the place not yet taken is worth a look already (Affordances: unvisited).
    if (exits.some(e => e.local && !been.has(e.destination.id)) || around.some(d => !been.has(d.id))) { return {}; }
    const on = this.ways(campaign, screen, at), unseen = on.at(-1);
    if (!unseen || on.length < 2) { return {}; }
    // By the name the company knows it by (the map's), else its own: a way to it is known, and named so.
    const name = screen.map.find(p => p.id === unseen)?.name
      ?? campaign.module.entities.find(e => e.id === unseen)?.name;
    const said = name ? `on toward ${name}` : 'on toward what is not yet seen';
    // The furthest along it that a row here goes to straight: a walk about the town, else the way's first leg.
    const walk = on.slice(0, -1).reverse().find(id => around.some(d => d.id === id));
    const out = Threshold.leaving(campaign, screen, at.named);
    const first = exits.find(e => e.destination.id === on[0] && !out?.has(e.id));
    const choice = walk ? `travel:${walk}` : first?.id;
    // In a site, never another way than the one on to the rest of it (Glance.inward), nor on toward a room whose
    // dwellers the company reckons beyond it: the rest of the barrow lay down past the back-stone, and this had led to
    // the cross-chamber toward the south recess, whose captain held it, and from there back again (OR-2430).
    const rest = [...at.inward].filter(id => id.startsWith('~')).map(id => id.slice(1));
    // Nor on past a room on the way there whose dwellers it reckons beyond it (OR-8094: from the fallen stones down
    // past the gate-hall's eels a hurt mage had fled, and up again, round and round).
    // Nor into the dark with nothing to see by (a lone warrior's candle had burned out in the ore pass: the gold led
    // out to the adit's mouth, and there the page led on into the dark again, five times over: the led lives' reading).
    // (A walk is the way it begins by: the page had marked nothing in a recess, the walk on past the hall being no exit
    // of it, OR-11318.)
    const held = (rest.length && !rest.includes(first?.id ?? '')) || on.some(p => Guarded.dreaded(campaign, p))
      || !!CompanyLight.of(campaign, screen).dark?.has(on[0]!)
      // Nor past a place whose own page said that what the aim waits on past it is beyond the company
      // (WaysOfAim.stopped).
      || on.some(p => WaysOfAim.stopped(campaign, p)?.held)
      // Nor on by a way the page where it starts would not lead by (Stranded).
      || Stranded.on(campaign, [screen.place.id, ...on]);
    return choice && !held ? { on: new Map([[choice, said]]),
      legs: { [choice]: on.length - (walk ? on.indexOf(walk) : 0) } } : {};
  }
  // The way to each place the company was told of and has not been (ToldNames, kept with the history: OR-10202),
  // told before it came where it stands, so that the four do not move under an act that tells of a way (Pointed leads
  // the rest with that one): the words said the place is there, so the way there leads on, saying who told of it. Near
  // alone: a walk about the town to it, or a way out of here straight to it; never across the hex (the map's).
  static told(campaign: CampaignView, screen: Screen): Map<string, string> {
    const out = new Map<string, string>(), here = screen.place.id;
    const { visited: been, told } = VisitedPlaces.account(campaign, campaign.playerActor ?? 'party');
    const around = new Set((screen.around ?? []).map(d => d.id));
    for (const [place, by] of told) {
      if (been.has(place) || place === here || Passages.leaves(campaign.module, here, [place])
        || CompanySenses.heardOnly(campaign, place)) { continue; }
      const exit = screen.exits.find(e => e.destination.id === place && !e.crosses && !e.blocked && !e.bearing);
      const choice = around.has(place) ? `travel:${place}` : exit?.id;
      const name = by && CompanySenses.label(campaign, by);
      if (choice && !out.has(choice)) { out.set(choice, name ? `as ${name} told you` : 'as you were told'); }
    }
    return out;
  }
  // The places on the way on, the first first. In a site whose way on is the way toward the rest of it (Glance.inward's
  // `~`), on toward that rest (SiteRest), not the nearest place unseen: the south recess of the barrow under
  // Oakhythe, its robbers' captain reckoned beyond the company, was the nearest from every room about it, and the way
  // on was held for it from each, so that nothing was marked there but the gold (OR-2017).
  private static ways(campaign: CampaignView, screen: Screen,
    at: { ways: (c: CampaignView, from: string) => string[]; inward: Set<string> }): string[] {
    const here = screen.place.id, site = [...at.inward].some(id => id[0] === '~')
      ? SiteOutsides.siteOf(EntityIndex.of(campaign.module.entities).byId, here) : undefined;
    return site ? SiteRest.way({ campaign }, here, site) ?? [] : at.ways(campaign, here);
  }
  // What the company has begun here and not done with (Acts.begun): the question gives it the first row (FourSeats). A
  // try at it that failed had put it off the page, behind the waits (OR-13284). And what would open a way from here
  // that something bars (WayBars.frees), which has a row there too. And every answer to one who is dying here, who will
  // not be there to be answered later (FourSeats.dying). And the talk with one of the company told to wait here, which
  // takes them along again (OR-13997: gone back for at the inn, she was on none of its four rows).
  static begun(campaign: CampaignView, screen: Screen): Pick<Glance, 'begun' | 'works' | 'owed'> {
    if (Engaged.holds(screen)) { return {}; }
    const left = new Set(screen.waiting?.filter(w => w.here).map(w => w.id));
    const begun = [...this.offered(campaign, o => Acts.begun(campaign, o)), ...screen.people.filter(p => left.has(p.id))
      .flatMap(p => p.acts.flatMap(a => a.does === 'talk_to' && a.command ? [a.command] : []))];
    const works = this.offered(campaign, o => WayBars.frees(campaign, screen.place.id, o));
    const last = new Set(screen.people.filter(p => p.dying).map(p => p.id));
    // By either name a row may do it by: each is said to one person, so that its schema is no other act's.
    const owed = last.size ? PlayerRevision.of(campaign).offered.filter(o => !!o.answers && last.has(o.speaker ?? ''))
      .flatMap(o => [o.id, ...o.schema ? [o.schema] : []]) : [];
    return { ...begun.length ? { begun } : {}, ...works.length ? { works } : {}, ...owed.length ? { owed } : {} };
  }
  // The acts offered that are so, by the command each one's row has: an act that asks for nobody and nothing but the
  // company is said by its name alone.
  private static offered(campaign: CampaignView, so: (o: Operator) => boolean): string[] {
    const own = `(${campaign.playerActor ?? 'party'})`;
    return PlayerRevision.of(campaign).offered.filter(so)
      .flatMap(o => [o.id, ...o.schema && o.id === o.schema + own ? [o.schema] : []]);
  }
  // The ways of a place in a site: the way the company came (CompanyRecall.back), as it is where somebody warns it off
  // in open country (Engaged.flight), and each open way on that it has not taken (OR-10864). The first page's rows were
  // chosen by weight, and a way nothing asked for was on no row until the compass was pressed: two cold players of 28
  // December stood at the head of a winze, and at a wall just broken through, with the way down on neither page. The
  // question gives each its place (OnwardRows).
  static onward(campaign: CampaignView, screen: Screen, recall: CompanyRecall): Pick<Glance, 'back' | 'onward'> {
    const enclosed = Itineraries.enclosed(campaign, screen.place.id);
    const on = this.untaken(campaign, screen, recall, enclosed);
    const back = enclosed || screen.warned ? recall.back(screen, id => Itineraries.enclosed(campaign, id)) : {};
    return { ...enclosed || Engaged.flight(screen, back.back) ? back : {}, ...on.length ? { onward: on } : {} };
  }
  // Never while the company is at a hand of cards or a riddle, whose moves the page is for (Engaged), nor in the dark,
  // whose first need is a light; nor out of doors in a town, whose page is its people's and its trades' first and whose
  // ways are a lens away (the hired hand's row on Porthalen's green had given its place to the old stones'). Nor a way
  // into an adventure only heard of (CompanySenses.heardOnly), which comes after the place's own and fills none of the
  // four: the news asked for at an inn, eight tracks to other countries had taken the page of the woods' edge from the
  // shepherd met there, three and four presses deep (OR-11022).
  private static untaken(campaign: CampaignView, screen: Screen, recall: CompanyRecall, enclosed: boolean): string[] {
    const here = screen.place.id, byId = EntityIndex.of(campaign.module.entities).byId;
    const streets = !enclosed && Spatial.ancestry(byId, here).some(e => e.space?.kind === 'settlement');
    if (streets || screen.dark || (Engaged.holds(screen) && !screen.warned)) { return []; }
    const inside = enclosed && !Itineraries.house(campaign, here), mine = SiteOutsides.siteOf(byId, here);
    const open = screen.exits.filter(e => !e.blocked && e.acts.length > 0
      && !CompanySenses.heardOnly(campaign, e.destination.id));
    return open.filter(e => (e.visited
      ? SiteOutsides.siteOf(byId, e.destination.id) !== mine && this.beyond(campaign, screen, recall, e.destination.id)
      : inside || !!SiteOutsides.siteOf(byId, e.destination.id))).map(e => e.id);
  }
  // A way into another site is one not taken while somewhere in it is known of and not yet been to.
  private static beyond(campaign: CampaignView, screen: Screen, recall: CompanyRecall, to: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, to);
    return !!site && !!KnownWays.first(campaign, screen.place.id,
      id => SiteOutsides.siteOf(byId, id) === site && !recall.been(id), { first: new Set([to]) });
  }
}
