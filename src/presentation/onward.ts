import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import { AimActing } from './aim-acting';
import { AimLeading } from './aim-lead';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { Laden } from './laden';
import { Passages } from './passages';
import type { PlayerRevision } from './player-revision';
import type { SiteWalk } from './site-walks';
import { SiteOutsides } from './site-outsides';
import { VisitedPlaces } from './visited-places';

// The aim's own way gone in one row, as far as it is known and there is nothing on it to choose, whatever ground it goes
// over (OR-14182): out of a barrow, up through the church and across the green to the smith. The walks of a town end at
// its edge and a site's at its door (SiteWalks), and eight led lives of a hundred moves each had walked 278 of their
// 800 presses so, a third of them onto a page with nothing on it to choose. Travel goes it a leg at a time, as it goes
// any walk, and stops for what is met; the row is the aim's alone, led to by its gold (AimStride) and drawn nowhere else.
// By the ways open now, through rooms the company has been in, and streets and open country whether it has or not, which
// are told as they are gone by; never a place where a band would fall on the company, or that one holds. A room first
// seen is not gone through. In a site it is not gone to either, so that the way into it stands on the page before it
// with what it risks; a house of a town is, whose door risks nothing.
export class Onward {
  // And home to whoever buys what the company can carry no more of, before the aim goes on (Laden.full).
  static walks(campaign: PlayerRevision['campaign'], here: string): SiteWalk[] {
    if (!here) { return []; }
    const aim = this.walk(campaign, here, this.along(campaign, here)), sale = this.walk(campaign, here, Laden.way(campaign, here));
    return [aim, sale?.id === aim?.id ? undefined : sale].filter(w => !!w);
  }
  private static walk(campaign: PlayerRevision['campaign'], here: string, on: readonly string[]): SiteWalk | undefined {
    if (on.length < 2) { return undefined; }
    const { byId } = EntityIndex.of(campaign.module.entities), been = VisitedPlaces.of(campaign, campaign.playerActor!);
    const { best } = KnownWays.tree(campaign, here, { clear: true, back: true });
    const safe = (id: string): boolean => !Guarded.fallOn(campaign, id) && !Guarded.beyond(campaign, id);
    const goes = (id: string): boolean => (been.has(id) || this.open(byId, id)) && safe(id);
    for (const id of on.slice(1).reverse()) {
      const way = best.get(id), stops = way?.legs.map(l => l.to) ?? [];
      if (way && stops.length > 1 && stops.slice(0, -1).every(goes) && (goes(id) || (this.house(byId, id) && safe(id)))
        && !Passages.leaves(campaign.module, here, stops)) {
        const from = this.under(byId, here), to = this.under(byId, id);
        return { id, way, aim: true, ...from === to ? {} : to ? { down: true as const } : { out: true as const } };
      }
    }
    return undefined;
  }
  // The places on the aim's way from here; and where it comes to a site the aim goes on into, been in already, on from
  // there as the aim would lead there. Down from the vault to the barrow's forecourt, the cross-chamber past it had
  // been another press.
  private static along(campaign: PlayerRevision['campaign'], here: string): readonly string[] {
    const on = this.from(campaign, here), mouth = on.at(-1);
    if (!mouth) { return on; }
    const { byId } = EntityIndex.of(campaign.module.entities), site = SiteOutsides.siteOf(byId, mouth);
    const more = site && site !== SiteOutsides.siteOf(byId, here) ? this.from(campaign, mouth) : [];
    return [...on, ...more.filter(id => !on.includes(id) && id !== here)];
  }
  private static from(campaign: PlayerRevision['campaign'], place: string): readonly string[] {
    const lead = AimLeading.at(campaign, { place: { id: place } });
    const on = lead ? AimLeading.along(campaign, lead, place) : [];
    return on.length || !lead ? on : AimActing.along(campaign, { place: { id: place }, people: [], things: [] }, lead);
  }
  // Out of doors, and no part of a site.
  private static open(byId: Map<string, Entity>, id: string): boolean {
    return byId.get(id)?.space?.shelter === 'outdoors' && !SiteOutsides.siteOf(byId, id);
  }
  // A house on a town's own ground.
  private static house(byId: Map<string, Entity>, id: string): boolean {
    return byId.get(id)?.space?.shelter === 'indoors' && !SiteOutsides.siteOf(byId, id)
      && Spatial.ancestry(byId, id).some(e => e.space?.kind === 'settlement');
  }
  private static under(byId: Map<string, Entity>, id: string): boolean {
    return byId.get(id)?.space?.shelter === 'underground';
  }
}
