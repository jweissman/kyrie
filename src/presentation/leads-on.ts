import type { Campaign } from '../campaign/campaign';
import type { Screen } from './screen-types';
import { Delta, EntityIndex } from 'kyr-lang';
import { EventDelta } from '../campaign/event-delta';
import { Passages } from './passages';
import { Threshold } from './threshold';
import { AimLeading } from './aim-lead';
import { SiteOutsides } from './site-outsides';
import { Guarded } from './guarded';
import { VisitedPlaces } from './visited-places';

// A visited way that leads on to the unseen (OR-1502): where every way about the place goes somewhere been, the one row
// toward the nearest place of the hex the company knows of and has not been to, by the ways it knows and can take
// (KnownWays.unseen: its places, the first first). At the shrine with the woods' edge walked, "To the edge of the old
// woods" leads on to the ride; from the store, the way back to the green does, where the green is the way. Inferred
// from the ways and where the company has been, never declared by an author. In a site too, from a dead-end recess
// (Glance.inward's way back toward the rest of it, unmarked for being been along: PB-24); in the dark too, where the
// light to hand leads first and the way is known. Never out of what the aim is about (Threshold.leaving), nor the way
// up toward the light with none to hand (Affordances: retreat), each a retreat drawn plain (test/small/frontier).
// Keyed by the row's choice: an exit's id, or `travel:` and the place for a walk about the town; each with what it
// leads on to, in words.
export class LeadsOn {
  // ways: the way-finder's (KnownWays.unseen); named: what the aim names; inward: Glance.inward's, where a way into a
  // site not yet taken is worth a look already.
  static of(campaign: Campaign, screen: Screen, at: { ways: (c: Campaign, from: string) => string[];
    named: Set<string>; inward: Set<string> }): { on?: Map<string, string> } {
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
    const held = (rest.length && !rest.includes(choice ?? '')) || on.some(p => Guarded.dreaded(campaign, p));
    return choice && !held ? { on: new Map([[choice, said]]) } : {};
  }
  // The way to each place the company was told of and has not been (ToldNames, kept with the history: OR-10202),
  // told before it came where it stands, so that the four do not move under an act that tells of a way (Pointed leads
  // the rest with that one): the words said the place is there, so the way there leads on, saying who told of it. Near
  // alone: a walk about the town to it, or a way out of here straight to it; never across the hex (the map's).
  static told(campaign: Campaign, screen: Screen): Map<string, string> {
    const out = new Map<string, string>(), here = screen.place.id, log = campaign.history;
    const company = campaign.playerActor ?? 'party', been = VisitedPlaces.of(campaign, company);
    let came = log.length - 1;
    while (came > 0 && !Delta.facts(EventDelta.of(log[came]!), 'at').some(([who]) => who === company)) { came--; }
    const told = new Map<string, string | undefined>();
    for (const e of log.slice(0, Math.max(0, came))) {
      for (const p of e.places ?? []) { if (!told.has(p)) { told.set(p, e.speaker); } }
    }
    const around = new Set((screen.around ?? []).map(d => d.id));
    for (const [place, by] of told) {
      if (been.has(place) || place === here || Passages.leaves(campaign.module, here, [place])) { continue; }
      const exit = screen.exits.find(e => e.destination.id === place && !e.crosses && !e.blocked && !e.bearing);
      const choice = around.has(place) ? `travel:${place}` : exit?.id;
      const name = by && EntityIndex.of(campaign.module.entities).byId.get(by)?.name.split(', ')[0];
      if (choice && !out.has(choice)) { out.set(choice, name ? `as ${name} told you` : 'as you were told'); }
    }
    return out;
  }
  // The places on the way on, the first first. In a site whose way on is the way toward the rest of it (Glance.inward's
  // `~`), on toward that rest (AimLeading.rest), not the nearest place unseen: the south recess of the barrow under
  // Oakhythe, its robbers' captain reckoned beyond the company, was the nearest from every room about it, and the way
  // on was held for it from each, so that nothing was marked there but the gold (OR-2017).
  private static ways(campaign: Campaign, screen: Screen,
    at: { ways: (c: Campaign, from: string) => string[]; inward: Set<string> }): string[] {
    const here = screen.place.id, site = [...at.inward].some(id => id[0] === '~')
      ? SiteOutsides.siteOf(EntityIndex.of(campaign.module.entities).byId, here) : undefined;
    return site ? AimLeading.restWay(campaign, here, site) ?? [] : at.ways(campaign, here);
  }
}
