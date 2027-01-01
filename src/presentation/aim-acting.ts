import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';
import { AimChain } from './aim-chain';
import { EntityIndex, type Operator } from 'kyr-lang';
import { PlayerFrame } from './player-frame';
import { PlayerRevision } from './player-revision';
import { Itineraries } from './itinerary';
import { Undertakings } from './undertakings';
import { AimLeading, type AimLead } from './aim-lead';
import { Guarded } from './guarded';
import { Passages } from './passages';
import { SiteOutsides } from './site-outsides';
import { CompanyRecall, type Standing } from './company-recall';
import { CompanySenses } from './company-senses';
import { TriedAgain } from './tried-again';
import { Processes } from '../process';

// The offered acts that act on the lead's step: done to or with what it names, a way to where it is, a journey to
// the town or site it lies in (as RunnerLed reads the four).
export class AimActing {
  // The way to the step that the frontier says is known, where it goes by ways of the hex.
  private static planned(campaign: CampaignView, here: string, lead: AimLead): string[] {
    const plan = lead.source === 'toward' && lead.next[0] ? Itineraries.plan(campaign, lead.next[0]) : undefined;
    // Never a way that leaves the hex, which is the map's (KnownWays.unmapped; the owner, 25 November).
    const legs = plan && !Passages.leaves(campaign.module, here, [plan.to]) ? plan.legs : [];
    return legs[0]?.from === here ? legs.map(l => l.to) : [];
  }
  // Or where the step is a site not yet come to: the way it is known to be gone to by, else to where it is gone into.
  private static toward(campaign: CampaignView, screen: Standing, lead: AimLead): string[] {
    const plan = this.planned(campaign, screen.place.id, lead);
    return plan.length ? plan : AimLeading.mouths(campaign, AimLeading.stand(campaign, screen), new Set(lead.next));
  }
  // Where whoever or whatever the step names is, no place itself: whoever sells what opens the aim's way (the means),
  // where the company knows they keep shop, never seen there yet (OR-8980: Streamvillage's chandler, for Cloudtower's
  // broken stair, the journey there laid and nothing gold). And someone never met whom the aim's own words place, there
  // (CompanySenses.toldFrom; OR-10897: the bell taken off its nail, the money held by Finnan, woodwright at Streamhold,
  // and no way out toward Streamhold gold).
  private static whereabouts(campaign: CampaignView, screen: Standing, lead: AimLead): string[] {
    const { byId } = EntityIndex.of(campaign.module.entities), def = Undertakings.followed(campaign);
    return lead.next.flatMap(id => byId.get(id)?.space ? [] : CompanyRecall.whereabouts(campaign, screen, id)
      ?? (lead.source === 'means' ? CompanyRecall.shop(campaign, id) : def
        && CompanySenses.toldFrom(campaign, def, id, screen.place.id)) ?? []);
  }
  // Where no way there is known but across the country (a journey's), the way out of the site, which is how it is set
  // out for: word of a spring taken home had gone up out of its deep by three rows, and then set out (OR-14182).
  private static outward(campaign: CampaignView, here: string): readonly string[] {
    const { byId } = EntityIndex.of(campaign.module.entities);
    return !SiteOutsides.enclosed(byId, here) ? []
      : Guarded.way(campaign, here, id => !SiteOutsides.enclosed(byId, id), { able: true })?.legs.map(l => l.to) ?? [];
  }
  // The places on the way there from here, where the step names no place, or names one that no way known comes to. Led
  // to a barrow whose stair she had only been told of, s0's warrior had gone back down to the vault beside it by the
  // green, the church and the crypt, a press each, over ground she had walked (OR-13489).
  static along(campaign: CampaignView, screen: Standing, lead: AimLead): readonly string[] {
    const to = new Set(this.whereabouts(campaign, screen, lead));
    const way = to.size ? Guarded.way(campaign, screen.place.id, to.has.bind(to), { able: true }) : undefined;
    const on = way?.legs.map(l => l.to) ?? this.toward(campaign, screen, lead);
    return on.length ? on : this.outward(campaign, screen.place.id);
  }
  static of(campaign: CampaignView, screen: Screen, lead: AimLead, cands: Candidate[]): Candidate[] {
    if (!lead.next.length) { return []; }
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const def = Undertakings.followed(campaign);
    // At the place the aim names, what its words are about is the step too: the pawl the aim is to bring up out of the
    // gate-well, found there, is taken for it (cold play 5, CL-33: "Collect the sea-gate's pawl" unmarked, the
    // frontier saying nothing here bore on the aim).
    const about = lead.source === 'here' && def ? Processes.of(campaign, def).words.participants : [];
    // Where what it waits on lies here to be found, the search of here acts on it (the drain's letters).
    const search = AimLeading.lies(campaign, AimLeading.stand(campaign, screen));
    const step = new Set([...lead.next, ...about, ...this.whereabouts(campaign, screen, lead)]);
    // Where the step is what bars the way, an act whose site is the bar acts on it too (the speaking door's words); one
    // whose site is the room the bar stands in does not (beads put in a casket there and taken out, over and over, for
    // a cage's wheel: OR-11102).
    const barred = lead.source === 'barred', skip = barred ? ['actor'] : ['actor', 'site'];
    const bound = PlayerFrame.of(campaign).bound(skip);
    const ways = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    // A way is on the step too where it is the first of the known way there (CL-65: from the barrow's halls the way
    // out to the daylight is two rooms long, and only a way straight to the step had counted).
    const here = screen.place.id, room = barred && !lead.next.includes(here);
    // Or the first leg of the way the frontier says is known (Itineraries.plan), where the step is a site and its
    // known way goes on to a room within it: the wood's edge had said the way toward the barrow known, and no way of
    // its own had acted on it, so the gold went round by the green and the store (OR-8860).
    const first = Guarded.step(campaign, here, id => id !== here && step.has(id), { able: true })
      ?? this.toward(campaign, screen, lead)[0];
    // Where the step is to stand here until the day (AimPlaced), the wait for first light acts on it.
    const dawn = lead.source === 'placed' && lead.next[0] === screen.place.id;
    return cands.filter(c => {
      // One of the ends a story here may come to is the player's to choose (OR-11112): the page leads to whoever it is
      // to be said to, and no further.
      if (c.kind !== 'talk' && c.whys.includes('ends')) { return false; }
      // Someone the aim names, spoken with already and with nothing new to say or be asked, is no step of it: the
      // collector whose library is sought had held the gold with every question put to him (OR-10721). One an act of
      // the place's own is done with still is (she who has come for the measure, to be paid off or talked round).
      if (c.kind === 'talk' && !c.unmet && !c.whys.length
        && !cands.some(o => o.own && o.kind !== 'talk' && o.subject === c.subject)) { return false; }
      // The talk with whoever sells what opens the way, led for that: whatever its first question is, which may be of
      // something else (a pedlar with news to be asked for had been led to once, and never again for her shovel).
      if (c.kind === 'talk' && c.whys.includes('means') && !c.whys.includes('answer')
        && lead.next.includes(c.subject ?? '')) { return true; }
      // A way by where it goes; an act at a way (a look at the door on it) by what it is done to.
      const id = c.command ?? c.choice, way = c.exit && c.kind === 'way' ? ways.get(c.exit) : undefined;
      const far = c.choice.startsWith('travel:') ? c.choice.slice('travel:'.length) : undefined;
      return (search && c.kind === 'search')
        || (!way && !far && (bound.get(id) ?? []).some(x => step.has(x)
          && !(x === here && (room || this.rests(campaign, id)))))
        || (!!way && (step.has(way) || way === first)) || (dawn && c.does === 'wait_for_light')
        || (!!far && [...step].some(x => Itineraries.within(byId, x, far)));
    });
  }
  // A night's rest, which is had in a place and does nothing to it: never the step of an aim for the place it is had
  // in. In a room of the company's own its bed was gold, the room bound as the one kept and the aim read as here, and
  // a life that followed the gold slept there eleven nights running (OR-10848).
  private static rests(campaign: CampaignView, id: string): boolean {
    return PlayerFrame.of(campaign).row(id)?.action.resolve?.name === 'recover';
  }
  // An act done again and again for an aim that counts (OR-8094; the owner, 9 December: gold paths "in circles"): the
  // commoner's living holds while wages(party) < 20, and a day's hire adds three; done once, the hire had counted as
  // done at the store (Glance.done), so the store led nothing for the aim, the page led away toward the headland, the
  // aim led back, and round four times, a torch bought each time. An act whose own changes increase what the followed
  // aim's condition counts toward a number is never done for the aim while the aim holds: doing it again is the step.
  static repeats(campaign: CampaignView, command: string): boolean {
    const def = Undertakings.followed(campaign);
    return !!def && Processes.of(campaign, def).repeats(command.split('(')[0]!);
  }
  // Whether an act done here for the aim is still its step: tried and not come off (CompanyRecall.missed, OR-241), one
  // the aim counts on doing again, or one whose own conclusion the world has undone since (CompanyRecall.undone); or
  // one the aim's chain wants now, which is asked of the world and never remembered (AimChain: the trout put in again,
  // the pot thrown out).
  static again(campaign: CampaignView, recall: CompanyRecall, here: string, command: string): boolean {
    const act = PlayerFrame.of(campaign).row(command)?.action;
    return act ? this.stands(campaign, recall, here, act)
      : TriedAgain.worth(PlayerFrame.of(campaign), here, command) || this.repeats(campaign, command);
  }
  // The same of an act at any place, the company there or not (AimLeads.there).
  static stands(campaign: CampaignView, recall: CompanyRecall, place: string, act: Operator): boolean {
    return TriedAgain.worth(PlayerFrame.of(campaign), place, act.id, act) || this.repeats(campaign, act.id)
      || (recall.undone(place, act.id) && this.wanted(campaign, act))
      || AimChain.steps(PlayerRevision.of(campaign), act);
  }
  // Whether what it concludes is what the aim waits on, and does not hold (Process.advancedBy).
  private static wanted(campaign: CampaignView, act: Operator): boolean {
    const def = Undertakings.followed(campaign);
    return !!def && Processes.of(campaign, def).advancedBy(act);
  }
}
