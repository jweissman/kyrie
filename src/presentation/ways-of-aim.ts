import { type Entity, EntityIndex } from 'kyr-lang';
import { Processes } from '../process';
import type { AimCase } from './aim-case';
import { AimAside } from './aim-aside';
import { AimLeading, type AimLead } from './aim-lead';
import { AimLeads } from './aim-leads';
import type { AimWays } from './aim-stand';
import { AimWaits } from './aim-waits';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { Knowing } from './knowing';
import { type Bar, LedAgain, type Stop } from './led-again';
import { PlayerRevision } from './player-revision';
import { Shut } from './shut';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { Stranded } from './stranded';
import { Undertakings } from './undertakings';
import { VisitedPlaces } from './visited-places';

type Campaign = AimCase['campaign'];
// What the aim's stops ask of the ways about the company (AimWays, AimStops), read of the campaign: which places it has
// been to, which lie along the way or past what bars it, where the page has said that the aim comes to a stop, and
// whether what barred it bars it still.
export class WaysOfAim {
  static of(campaign: Campaign, here: string, lead: AimLead): AimWays {
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    const { byId } = EntityIndex.of(campaign.module.entities);
    return { name: CompanySenses.label.bind(CompanySenses, campaign), been: been.has.bind(been),
      within: KnownWays.within.bind(KnownWays, byId),
      from: this.from.bind(this, campaign, lead, new Map()), further: this.further.bind(this, campaign, new Map()),
      falls: Guarded.fallOn.bind(Guarded, campaign),
      over: this.over.bind(this, campaign, lead), called: this.called.bind(this, campaign, byId, here),
      stopped: this.stopped.bind(this, campaign), ends: this.ends.bind(this, campaign, lead),
      waits: this.waits.bind(this, campaign), wants: Shut.wants.bind(Shut, campaign),
      shut: this.shut.bind(this, campaign, lead),
      ...lead.bar ? { wanted: lead.bar } : {} };
  }
  // Read once from each place for the aim's case at a glance: each row that bears on the aim is asked where it stops on
  // that way, and the way had been laid again for each, some eleven times a turn (OR-12623).
  private static from(campaign: Campaign, lead: AimLead, laid: Map<string, readonly string[]>, place: string):
    readonly string[] {
    const on = laid.get(place) ?? AimLeading.along(campaign, lead, place);
    laid.set(place, on);
    return on;
  }
  // From afar the aim leads to the outside of the site its step is in, and no further (AimLeading.along).
  private static further(campaign: Campaign, laid: Map<string, readonly string[]>, place: string): readonly string[] {
    const on = laid.get(place) ?? this.onward(campaign, place);
    laid.set(place, on);
    return on;
  }
  private static onward(campaign: Campaign, place: string): readonly string[] {
    const lead = AimLeading.of(campaign, AimLeading.stand(campaign, { place: { id: place } }));
    return lead?.next.length ? AimLeading.along(campaign, lead, place) : [];
  }
  // Where along its way from here, or here, the page has said that the aim is held, and it stands so: from afar, into
  // the site its step is in too (further).
  static halt(campaign: Campaign, here: string): string | undefined {
    if (!this.mayHalt(campaign)) { return undefined; }
    const on = this.onward(campaign, here), within = on.length ? this.onward(campaign, on.at(-1)!) : [];
    return [here, ...on, ...within].find(place => this.stopped(campaign, place)?.held);
  }
  // Whether anything could hold the aim anywhere: a stop it was shown somewhere as held, or a site it names whole that
  // the company has been in (through). Else its way is not laid to look for one: each aim held is asked on every page.
  private static mayHalt(campaign: Campaign): boolean {
    if (LedAgain.of(campaign).holds) { return true; }
    const def = Undertakings.followed(campaign), about = def ? Processes.of(campaign, def).about : undefined;
    if (!about?.size) { return false; }
    const { byId } = EntityIndex.of(campaign.module.entities);
    return [...VisitedPlaces.account(campaign, campaign.playerActor ?? 'party').visited]
      .some(place => about.has(SiteOutsides.siteOf(byId, place) ?? ''));
  }
  private static waits(campaign: Campaign): string | undefined {
    const def = Undertakings.followed(campaign);
    return def && AimWaits.ahead(campaign, def);
  }
  private static shut(campaign: Campaign, lead: AimLead, place: string): string | undefined {
    return KnownWays.shut(campaign, place, new Set(lead.next.slice(0, 1)));
  }
  private static over(campaign: Campaign, lead: AimLead, from: string): string[] {
    const to = CompanyRecall.where(campaign, lead.next[0]!) ?? lead.next[0]!;
    return to === from ? [] : AimLeading.toward(campaign, from, to);
  }
  private static called(campaign: Campaign, byId: Map<string, Entity>, here: string, place: string):
    string | undefined {
    const site = SiteOutsides.siteOf(byId, place);
    return site && CompanySenses.label(campaign, SiteOutsides.siteOf(byId, here) === site ? place : site);
  }
  // What the page said where the aim came to a stop, for as long as it stands. What barred the way there stands no more
  // once the company has what opens it. One for what is beyond the company stands for as long as that is, asked of the
  // world as it is from the place it was met at, whatever was done meanwhile (OR-11691): a strongroom that wanted
  // lockwork or a crowbar had been gone back to seven times, after a stone put on a heap, a word learnt on the road and
  // a night's camp, by a cleric with neither. Any other stands till enough has been done for it to lapse (LedAgain),
  // and past that while there is still no going on from there; one for an hour, till that comes (OR-12375: sent from
  // the hall at seven to wait for noon, a company had heard the horn and been led all round the Ward till it was over).
  static stopped(campaign: Campaign, place: string): Stop | undefined {
    const led = LedAgain.of(campaign), was = led.stop(place), stop = was?.kept ? undefined : led.stopped(place);
    if (was?.till !== undefined && was.till <= campaign.elapsed) { return undefined; }
    // A try that failed there twice is what is left to do there, once it is worth another, whatever else has been seen.
    if (was?.tried) { return stop; }
    const through = this.through(campaign, place);
    if (through) { return through; }
    if (stop) { return stop.bar && !stop.bar.works && Shut.opened(campaign, stop.bar) ? undefined : stop; }
    return was && !was.bar && this.still(campaign, was, place) ? this.anew(campaign, was, place)
      : this.had(campaign, place);
  }
  // One for what is beyond the company, said as it is now, much having been done since: the night slept that they were
  // told at the king's door to take first, s0's thief was told of it for forty pages more (28 December, DR-510). Not
  // where whom to ask was said in it.
  private static anew(campaign: Campaign, stop: Stop, place: string): Stop {
    const said = !stop.held || stop.hands === 'asked' ? undefined
      : PlayerRevision.of(campaign).reading(`stop said|${campaign.following?.id ?? ''}|${place}`,
        () => AimAside.kept(campaign, place)?.said);
    return said ? { ...stop, said } : stop;
  }
  // Where someone the aim's step is with, stood beside before it was followed, waits for something else first
  // (AimLeads.waiting): a stop, as if the page there had said so.
  private static had(campaign: Campaign, place: string): Stop | undefined {
    const at = AimLeading.stand(campaign, { place: { id: Knowing.here(campaign) ?? '' } });
    return place !== at.here && CompanyRecall.of(campaign).been(place)
      && AimLeads.waiting(campaign, AimLeading.of(campaign, at)?.next ?? []).has(place)
      ? { said: AimAside.unfound, held: false } : undefined;
  }
  // A room of the site the aim names whole, all of it seen and nothing there to go on to: from outside it too, and for
  // as long as that is so. "You have been everywhere in the cave" said at its mouth, a monk had been led back in from
  // the road five times, each for another reason, and at last nowhere (OR-13286).
  private static through(campaign: Campaign, place: string): Stop | undefined {
    const def = Undertakings.followed(campaign);
    const { visited } = VisitedPlaces.account(campaign, campaign.playerActor ?? 'party');
    const about = def && visited.has(place) ? Processes.of(campaign, def).about : undefined;
    const said = about && SiteRest.seen({ campaign }, place, about);
    const lead = said ? AimLeading.of(campaign, AimLeading.stand(campaign, { place: { id: place } })) : undefined;
    return said && lead?.source === 'here' && !AimLeads.there(campaign, place)
      ? { said, held: true, through: true } : undefined;
  }
  // Whether a stop met at a place, or further in from it, stands no more: what held the way there, or barred it, can be
  // seen to now. Such a place is not finished with, though nothing has been done since but to sleep: Palelake, left for
  // its hounds, was led to no more for twenty-four pages of town, once a night had made them a fight to be had
  // (OR-11711).
  static reopened(campaign: Campaign, place: string): boolean {
    const met = LedAgain.of(campaign).halts;
    if (!met.size) { return false; }
    const there = [place, ...this.onward(campaign, place)].filter(p => met.has(p));
    return there.length > 0 && !there.some(p => this.stopped(campaign, p));
  }
  private static still(campaign: Campaign, stop: Stop, place: string): boolean {
    return PlayerRevision.of(campaign).reading(`stop|${campaign.following?.id ?? ''}|${place}|${stop.held}`,
      () => stop.held ? AimAside.keeps(campaign, place) : this.stranded(campaign, place));
  }
  // A stop as the page says it here: whether the world says so of this place too.
  static met(campaign: Campaign, here: string, stop: Stop | undefined): Stop | undefined {
    return stop?.held && !stop.bar && this.still(campaign, stop, here) ? { ...stop, kept: true } : stop;
  }
  // One with nothing there to go on by: while the aim's step, asked from there, is somewhere else and no way the
  // company could be led by goes on to it, and nothing done there would bring the aim about (OR-11690: a winding-house
  // whose one way on was a cage on a worn chain, a fall that could kill, was gone out to from the next room, and back,
  // after each thing looked at there).
  private static stranded(campaign: Campaign, place: string): boolean {
    const lead = AimLeading.of(campaign, AimLeading.stand(campaign, { place: { id: place } }));
    const here = lead?.next.some(id => (CompanyRecall.where(campaign, id) ?? id) === place);
    return !!lead?.next.length && !here && this.ends(campaign, lead, place) && !AimLeads.there(campaign, place);
  }
  // And never where whoever or whatever is to be got for the aim is, that place found to have nothing when its step was
  // another: the Green had stopped it for the mill yard past the gap, before Nan there was known to sell the shovel.
  private static ends(campaign: Campaign, lead: AimLead, place: string): boolean {
    if (lead.source === 'means' && (CompanyRecall.where(campaign, lead.next[0]!) ?? lead.next[0]) === place
      && LedAgain.of(campaign).stop(place)?.to !== `${lead.source}|${lead.next.join()}`) { return false; }
    const on = AimLeading.along(campaign, lead, place);
    return !on.length || Stranded.on(campaign, [place, ...on]);
  }
  // A bar where it stands, and whether anything can be done to it: an act here names it (tried), or the company has
  // what opens it and not yet the way of it.
  static bar(campaign: Campaign, bar: Bar, tried: boolean): Bar {
    return tried || Shut.opened(campaign, bar) ? { ...bar, works: true } : bar;
  }
}
