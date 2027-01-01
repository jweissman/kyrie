import { EntityIndex, type Entity } from 'kyr-lang';
import { AimActing } from './aim-acting';
import { AimLeading } from './aim-lead';
import { Guarded } from './guarded';
import { HeldLead } from './held-lead';
import { HomeTown } from './home-town';
import { KnownWays } from './known-ways';
import { Laden } from './laden';
import { Outmatched } from './outmatched';
import { Passages } from './passages';
import { PlayerRevision } from './player-revision';
import type { SiteWalk } from './site-walks';
import { SiteOutsides } from './site-outsides';
import { Undertakings } from './undertakings';
import { VisitedPlaces } from './visited-places';

// The aim's own way gone in one row, as far as it is known and there is nothing on it to choose, whatever ground it
// goes over (OR-14182): out of a barrow, up through the church and across the green to the smith. The walks of a town
// end at its edge and a site's at its door (SiteWalks), and eight led lives of a hundred moves each had walked 278 of
// their 800 presses so, a third of them onto a page with nothing on it to choose. Travel goes it a leg at a time, as it
// goes any walk, and stops for what is met; the row is the aim's alone, led to by its gold (AimStride) and drawn
// nowhere else. By the ways open now, through rooms the company has been in, and streets and open country whether it
// has or not, which are told as they are gone by; never a place where a band would fall on the company, or that one
// holds. A room first seen is never gone through: the walk ends there, which is what it was made for.
export class Onward {
  // And so to what the aim waits on: whoever buys what the company can carry no more of (Laden.full), somebody it knows
  // who would come along (Outmatched.hand), and the town it goes home to, for a bed, a light or work.
  static walks(campaign: PlayerRevision['campaign'], here: string): SiteWalk[] {
    if (!here) { return []; }
    return PlayerRevision.of(campaign).reading(`onward:${here}`, () => this.laid(campaign, here));
  }
  private static laid(campaign: PlayerRevision['campaign'], here: string): SiteWalk[] {
    // With none followed, of the one the page would have taken up, which is set out on by it (HeldWay).
    const taken = Undertakings.followed(campaign) ? undefined : HeldLead.pulled(campaign)?.id;
    const on = this.along(taken ? Undertakings.as(campaign, taken) : campaign, here);
    const hand = Outmatched.hand(campaign)?.at, inTown = HomeTown.rooms(campaign);
    const ways = [on, Laden.way(campaign, here), hand ? this.nearest(campaign, here, id => id === hand) : [],
      inTown(here) ? [] : this.nearest(campaign, here, inTown)];
    const walks = ways.map(on => this.walk(campaign, here, on)).filter(w => !!w);
    return walks.filter((w, i) => walks.findIndex(x => x.id === w.id) === i);
  }
  private static nearest(campaign: PlayerRevision['campaign'], here: string, to: (id: string) => boolean):
    readonly string[] {
    return KnownWays.way(campaign, here, to, { able: true })?.legs.map(l => l.to) ?? [];
  }
  private static walk(campaign: PlayerRevision['campaign'], here: string, on: readonly string[]):
    SiteWalk | undefined {
    if (on.length < 2) { return undefined; }
    const { byId } = EntityIndex.of(campaign.module.entities), been = VisitedPlaces.of(campaign, campaign.playerActor!);
    const { best } = KnownWays.tree(campaign, here, { clear: true, back: true });
    for (const id of on.slice(1).reverse()) {
      const way = best.get(id), stops = way?.legs.map(l => l.to) ?? [];
      if (way && stops.length > 1 && stops.slice(0, -1).every(stop => been.has(stop) || this.open(byId, stop))
        && !stops.some(stop => this.barred(campaign, stop)) && !Passages.leaves(campaign.module, here, stops)) {
        return { id, way, aim: true, ...this.leading(byId, here, id) };
      }
    }
    return undefined;
  }
  // The places on the aim's way from here; and where it comes to a site the aim goes on into, been in already, on from
  // there as the aim would lead there. Down from the vault to the barrow's forecourt, the cross-chamber past it had
  // been another press.
  private static along(campaign: PlayerRevision['campaign'], here: string): readonly string[] {
    const on = this.from(campaign, here), mouth = on.at(-1);
    if (!mouth || AimLeading.at(campaign, { place: { id: here } })?.next.includes(mouth)) { return on; }
    const { byId } = EntityIndex.of(campaign.module.entities), site = SiteOutsides.siteOf(byId, mouth);
    const more = site && site !== SiteOutsides.siteOf(byId, here) ? this.from(campaign, mouth) : [];
    return [...on, ...more.filter(id => !on.includes(id) && id !== here)];
  }
  private static from(campaign: PlayerRevision['campaign'], place: string): readonly string[] {
    const lead = AimLeading.at(campaign, { place: { id: place } });
    const on = lead ? AimLeading.along(campaign, lead, place) : [];
    return on.length || !lead ? on : AimActing.along(campaign, { place: { id: place }, people: [], things: [] }, lead);
  }
  private static barred(campaign: PlayerRevision['campaign'], id: string): boolean {
    return Guarded.fallOn(campaign, id) || !!Guarded.beyond(campaign, id);
  }
  private static open(byId: Map<string, Entity>, id: string): boolean {
    const space = byId.get(id)?.space;
    return space?.shelter === 'outdoors' || (space?.kind !== 'room' && !SiteOutsides.enclosed(byId, id));
  }
  // Out, from under the ground or from a site, to open ground; or down under it.
  private static leading(byId: Map<string, Entity>, here: string, to: string): Pick<SiteWalk, 'out' | 'down'> {
    const site = SiteOutsides.siteOf(byId, here), under = this.under(byId, here);
    if (this.under(byId, to)) { return under ? {} : { down: true }; }
    return under || (site && site !== SiteOutsides.siteOf(byId, to)) ? { out: true } : {};
  }
  private static under(byId: Map<string, Entity>, id: string): boolean {
    return byId.get(id)?.space?.shelter === 'underground';
  }
}
