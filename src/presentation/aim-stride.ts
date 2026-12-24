import type { CampaignView } from '../campaign-view';
import { EntityIndex, Spatial } from 'kyr-lang';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';
import type { AimLead } from './aim-lead';
import { CompanyRecall } from './company-recall';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { SiteOutsides } from './site-outsides';
import { VisitedPlaces } from './visited-places';

// The gold over ground the company has walked goes as far along the known way as one row here goes, as a way that
// leads on to the unseen does (LeadsOn): the walk about the town, which passes only through places it has been. Home
// with word of the bell and down to the stair again, twelve led lives of sixteen had been led five places each way one
// at a time, eleven of a life's first hundred moves, though the page had the walk from the fallen stones to the inn on
// it all along (the led lives taken apart, OR-11102). Leg by leg still, as any walk goes, and stopped by what stops
// one.
// Never past a place, nor to one, where a band would fall on the company, met already or not: the gold goes there a
// step at a time, and what a row says of a way's danger stays on the way that has it.
export class AimStride {
  // The walk that goes furthest along the way to the lead's step, past where this row goes; none where the row is the
  // furthest there is.
  static of(campaign: CampaignView, screen: Screen, at: { lead: AimLead; step: Pick<Candidate, 'exit' | 'choice'>;
    cands: readonly Candidate[]; grave: readonly string[] }): Candidate | undefined {
    const around = screen.around ?? [], to = this.to(screen, at.step);
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    if (!to || !around.length || !been.has(to)) { return undefined; }
    const on = this.way(campaign, screen.place.id, at.lead), from = on.indexOf(to);
    if (from < 0) { return undefined; }
    const walks = new Map(around.filter(d => !d.descent && !d.crosses && d.stops?.every(id => been.has(id)
      && !Guarded.fallOn(campaign, id))).map(d => [d.id, `travel:${d.id}`]));
    for (const place of on.slice(from + 1).reverse()) {
      const walk = at.cands.find(c => c.choice === walks.get(place) && !c.held && !c.barred
        && !c.marks.some(m => at.grave.includes(m.kind)));
      if (walk) { return walk; }
    }
    return undefined;
  }
  // Where a row comes to: a way out's place, a walk's about the town, or the last place of a journey, which is named by
  // the whole it goes to (to Wrayford Bridge, its end under the gatehouse: the aim stopped there, and every street of
  // the town had led back to it, eleven times in a cleric's last thirty moves).
  static to(screen: Screen, row: Pick<Candidate, 'exit' | 'choice'>): string | undefined {
    const journey = [...screen.around ?? [], ...screen.destinations ?? []].find(d => row.choice === `travel:${d.id}`);
    return screen.exits.find(e => e.id === row.exit)?.destination.id ?? journey?.stops?.at(-1) ?? journey?.id;
  }
  // The places on the known way to the lead's step, the first first: where the company knows it to be, or, where no way
  // it knows comes there, into the site it is a room of (AimLeading.mouth), or as near as the building or settlement
  // it stands in (the bridge, for its gatehouse, the ward's stair shut); by the way the gold leads by (KnownWays.led).
  static way(campaign: CampaignView, here: string, lead: AimLead): string[] {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const step = new Set(lead.next.map(id => CompanyRecall.where(campaign, id) ?? id));
    const sites = new Set([...step].flatMap(id => SiteOutsides.siteOf(byId, id) ?? []));
    const known = this.known(campaign, here, id => [...step].some(s => KnownWays.within(byId, id, s)));
    if (known.length || sites.has(SiteOutsides.siteOf(byId, here) ?? '')) { return known; }
    if (sites.size) { return this.known(campaign, here, id => sites.has(SiteOutsides.siteOf(byId, id) ?? '')); }
    for (const whole of [...step].flatMap(id => Spatial.ancestry(byId, id).slice(1))) {
      if (!whole.space || !this.held.has(whole.space.kind)) { continue; }
      if (KnownWays.within(byId, here, whole.id)) { return []; }
      const near = this.known(campaign, here, id => KnownWays.within(byId, id, whole.id));
      if (near.length) { return near; }
    }
    return [];
  }
  private static readonly held = new Set<string>(['building', 'settlement']);
  private static known(campaign: CampaignView, here: string, to: (id: string) => boolean): string[] {
    const way = KnownWays.way(campaign, here, to, { able: true, clear: true })
      ?? KnownWays.way(campaign, here, to, { able: true });
    return way?.legs.map(l => l.to) ?? [];
  }
}
