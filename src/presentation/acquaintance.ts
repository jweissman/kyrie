import { type Call, EntityIndex } from 'kyr-lang';
import type { Acquainted, Dealing, Ware } from '../process';
import { AimAside } from './aim-aside';
import { AimLeading } from './aim-lead';
import { CompanyLight } from './company-light';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { DangerSense } from './danger-sense';
import { Guarded } from './guarded';
import { Itineraries } from './itinerary';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { LightSought } from './light-sought';
import type { PlayerRevision } from './player-revision';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { SiteScale } from './site-scale';
import { Strangers } from './strangers';
import { VisitedPlaces } from './visited-places';
import { WayPast } from './way-past';

// What the company knows and what it reckons, from where it stands, as the runtime asks it (Recourses, OR-8751): each
// a reading the player keeps already. Which of them stands in an aim's way, who is to be asked for it and by what act
// is decided there, never here.
export class Acquaintance implements Acquainted {
  constructor(private readonly now: PlayerRevision, private readonly here: string) {}
  beyond(band: string): boolean { return DangerSense.beyond(this.campaign, band); }
  fells(band: string): boolean { return DangerSense.fells(this.campaign, band); }
  slight(band: string): boolean { return (DangerSense.there(this.campaign, band)?.danger ?? 'slight') === 'slight'; }
  where(who: string): string | undefined { return CompanyRecall.found(this.campaign, who); }
  met(who: string): boolean { return !!CompanyRecall.of(this.campaign).sawAt(who); }
  knows(who: string): boolean {
    return !Strangers.unmet({ campaign: this.campaign }, { id: who, name: CompanySenses.label(this.campaign, who) });
  }
  told(who: string): boolean { return !!Knowing.toldAt(this.campaign, who); }
  held(): string | undefined { return AimAside.keeper(this.campaign, { place: { id: this.here } })?.room; }
  // The site the aim goes into, or stands in, gone into already, with nothing more of it open from here (SiteRest). A
  // room with somebody in it beyond the company opens no more of it than its door had: from the door of the Delvers'
  // hall, a bear inside, s4's thief was told to ask for a hand, and from beside the bear led on past it, alone and
  // hurt, to the mud elementals' own room (OR-13287). Never one that lets the company be: past the hobs parleyed with
  // at their hold's mouth, their cavern is the way on.
  spent(): string | undefined {
    const lead = AimLeading.at(this.campaign, { place: { id: this.here } }), next = lead?.next[0];
    if (!next || !['toward', 'deeper', 'here'].includes(lead.source)) { return undefined; }
    const at = { campaign: this.campaign }, site = SiteOutsides.siteOf(this.places, next);
    const among = !!site && Guarded.hostile(this.campaign, this.here);
    return site && SiteRest.goneInto(at, site) && (among || !SiteRest.first(at, this.here, site)) ? site : undefined;
  }
  // The site the aim goes into, never been in: at the way in, or in a house an hour from it at most. Said in a taproom,
  // of a town across the country, it held the setting out up; and let be in the town below the stones, it was said at
  // the stones, and the gold went straight back down for them (OR-12449). Or the first place under the ground on the
  // aim's way, as near, while the company has been in none: a town's cellar or crypt is no site (OR-13290: a life led
  // straight down under the village's church came to its first fight alone, and took somebody on at press 38).
  entering(): string | undefined {
    const lead = AimLeading.at(this.campaign, { place: { id: this.here } }), next = lead?.next[0];
    const site = next && lead.source === 'toward' ? KnownWays.site(this.campaign, next) : undefined;
    if (!next || (site && SiteRest.goneInto({ campaign: this.campaign }, site))) { return undefined; }
    const way = KnownWays.way(this.campaign, this.here,
      id => id === next || (!!site && SiteOutsides.siteOf(this.places, id) === site), { able: true });
    return way && way.minutes <= 60 ? site ?? this.below(way.legs.map(leg => leg.to)) : undefined;
  }
  private below(way: readonly string[]): string | undefined {
    const been = VisitedPlaces.of(this.campaign, this.campaign.playerActor ?? 'party');
    return [...been].some(id => this.under(id)) ? undefined : way.find(id => this.under(id));
  }
  private under(place: string): boolean { return this.places.get(place)?.space?.shelter === 'underground'; }
  way(to: string): { by?: string; journey: boolean } {
    const by = to === this.here ? undefined : WayPast.first(this.campaign, this.here, id => id === to);
    return { ...by ? { by } : {}, journey: this.setOutFor(to) };
  }
  // Whether it is somewhere to set out for, planning only it and whatever could stand in its place (a door of its name,
  // or one it is behind): each step of the gold toward somebody asks it of one place, and had planned the country's.
  private setOutFor(to: string): boolean {
    return Itineraries.destinations(this.campaign, { only: this.standsFor.bind(this, to) }).some(d => d.id === to);
  }
  private standsFor(to: string, id: string, ways: readonly Call[] = []): boolean {
    return id === to || this.places.get(id)?.name === this.places.get(to)?.name
      || SiteScale.behind(this.campaign.module.entities, id, ways) === to;
  }
  nearest(places: ReadonlySet<string>): string | undefined {
    return KnownWays.way(this.campaign, this.here, id => places.has(id), { able: true })?.legs.at(-1)?.to;
  }
  // In the open, in a house, or beside a foe; not where the aim's step is here, nor within a site, where it goes on:
  // led up from the undercroft for one at the landing, a warrior had not come to the vault a room off. Nor where
  // something other than a fight holds the aim, which the page says (AimMeanwhile). Held by the troll in the next room,
  // it is hands that it wants: from the adit's mouth the gold had gone on down to him (OR-13926).
  turning(): boolean {
    const { shelter = '' } = this.places.get(this.here)?.space ?? {}, { campaign, here } = this;
    const lead = AimLeading.at(campaign, { place: { id: here } });
    const within = shelter === 'underground' || shelter === 'indoors' && !!SiteOutsides.siteOf(this.places, here);
    return !!lead && !lead.next.includes(here) && (!within || Guarded.hostile(campaign, here))
      && (AimAside.otherwise(campaign, here)?.hands ?? true);
  }
  onward(): readonly string[] | undefined {
    const lead = AimLeading.at(this.campaign, { place: { id: this.here } });
    const step = new Set(lead?.next.map(id => CompanyRecall.where(this.campaign, id) ?? id));
    if (!lead || step.has(this.here)) { return undefined; }
    const first = KnownWays.first(this.campaign, this.here, id => id !== this.here && step.has(id), { able: true });
    return first && first === CompanyRecall.of(this.campaign).came ? undefined : lead.next;
  }
  // (Where the company knows the one it names to be, never where they went unseen: OR-880.)
  step(): string | undefined {
    const lead = AimLeading.at(this.campaign, { place: { id: this.here } }), next = lead?.next[0];
    return next && !['barred', 'means', 'placed', 'route'].includes(lead.source)
      ? CompanyRecall.where(this.campaign, next) : undefined;
  }
  lit(): string | undefined {
    const seen = CompanyLight.wanted(this.campaign, this.here);
    return seen && WayPast.light(this.campaign, this.here, seen);
  }
  dark(): string | undefined { return LightSought.ahead(this.campaign, this.here); }
  dealing(ware: Ware): Dealing | undefined {
    const { campaign } = this, { seller } = ware, at = CompanyRecall.shop(campaign, seller);
    if (!at) { return undefined; }
    const price = CompanySenses.priced(campaign, ware), refused = CompanySenses.refused(campaign, seller);
    return { at, met: CompanySenses.met(campaign, seller), refused, ...price === undefined ? {} : { price } };
  }
  private get campaign() { return this.now.campaign; }
  private get places() { return EntityIndex.of(this.campaign.module.entities).byId; }
}
