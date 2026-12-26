import { type Entity, EntityIndex } from 'kyr-lang';
import { WayBars } from '../process';
import type { AimCase } from './aim-case';
import { AimLeading, type AimLead } from './aim-lead';
import type { AimWays } from './aim-stand';
import { AimWaits } from './aim-waits';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { type Bar, LedAgain, type Stop } from './led-again';
import { SiteOutsides } from './site-outsides';
import { Undertakings } from './undertakings';
import { VisitedPlaces } from './visited-places';

type Campaign = AimCase['campaign'];
// What the aim's stops ask of the ways about the company (AimWays, AimStops), read of the campaign: which places it has
// been to, which lie along the way or past what bars it, where the page has said that the aim comes to a stop, and
// whether what barred it bars it still.
export class WaysOfAim {
  static of(campaign: Campaign, here: string, lead: AimLead): AimWays {
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party'), led = LedAgain.of(campaign);
    const { byId } = EntityIndex.of(campaign.module.entities);
    return { name: CompanySenses.label.bind(CompanySenses, campaign), been: been.has.bind(been),
      within: KnownWays.within.bind(KnownWays, byId),
      from: AimLeading.along.bind(AimLeading, campaign, lead), falls: Guarded.fallOn.bind(Guarded, campaign),
      over: this.over.bind(this, campaign, lead), called: this.called.bind(this, campaign, byId, here),
      stopped: this.stopped.bind(this, campaign, led), waits: this.waits.bind(this, campaign) };
  }
  private static waits(campaign: Campaign): string | undefined {
    const def = Undertakings.followed(campaign);
    return def && AimWaits.ahead(campaign, def);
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
  // What barred the way there stands no more once the company has what opens it.
  private static stopped(campaign: Campaign, led: LedAgain, place: string): Stop | undefined {
    const stop = led.stopped(place), bar = stop?.bar;
    return bar && !bar.works && this.opens(campaign, bar.thing) ? undefined : stop;
  }
  // A bar where it stands, and whether anything can be done to it: an act here names it (tried), or the company has
  // what opens it and not yet the way of it.
  static bar(campaign: Campaign, bar: Bar, tried: boolean): Bar {
    return tried || this.opens(campaign, bar.thing) ? { ...bar, works: true } : bar;
  }
  private static opens(campaign: Campaign, thing: string): boolean {
    return !!WayBars.opening(campaign, campaign.playerActor ?? 'party', thing)?.able;
  }
}
