import type { Campaign } from '../campaign/campaign';
import { EntityIndex, Spatial } from 'kyr-lang';
import type { Screen } from '../ui/screen-types';
import { CompanyRecall } from './company-recall';
import { SiteOutsides } from './site-outsides';

// Where the glance reads its leads to go (Glance.reading): whom the aim followed names, where the company knows them
// to stand; and, where a site is walked, which way out of it the way on goes.
export class AimPlaces {
  // Whom the aim followed names leads to where they stand, where the company knows the place: the merchant with the
  // corn-store's key, in his shop off the green, had been one face among many, and nothing on the green led to him
  // (the owner's play, 6 November: M19-86).
  // Not where the aim names a place of its own: "ask at the inn" of a debt is the inn, and the creditor named in it had
  // led back to the shop just left with nothing to pay (the owner, 7 November). Where the aim gives their address
  // ("Lothar at Brockfield"), they are sought there until they are seen.
  static whereabouts(campaign: Campaign, screen: Screen, ids: Set<string>, addresses: Set<string>):
    Set<string> {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    if ([...ids].some(id => byId.get(id)?.space?.kind === 'room')) { return ids; }
    const known = new Set([...screen.map.map(p => p.id), ...screen.exits.map(e => e.destination.id)]);
    // Where the company last saw them, or, never seen, the most particular address the aim's words give: never where
    // they went unseen (OR-880), nor the room within the address the world has them in, never told (OR-881).
    const at = [...ids].map(id => CompanyRecall.whereabouts(campaign, screen, id))
      .filter((s): s is string => !!s && known.has(s) && !ids.has(s));
    const unseen = [...ids].some(id => !byId.get(id)?.space && !CompanyRecall.whereabouts(campaign, screen, id));
    const told = unseen ? [...addresses].filter(a => !['region', 'plane'].includes(byId.get(a)?.space?.kind ?? '')
      && ![...addresses].some(b => b !== a && Spatial.ancestry(byId, b).some(e => e.id === a))) : [];
    return at.length || told.length ? new Set([...ids, ...at, ...told]) : ids;
  }
  // A site walked is not gone out of one way while the way on to the unseen goes out of it by another (OR-3023: from
  // the fallen stones the old woods' way out had gone up the ride, and the town's way on had led back down toward the
  // barrow's rooms not yet seen): the way on, alone.
  static leaving(campaign: Campaign, screen: Screen, at: { inward: Set<string>; on?: Map<string, string> }):
    Set<string> {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, screen.place.id);
    const to = screen.exits.find(e => at.on?.has(e.id))?.destination.id;
    const out = !!to && SiteOutsides.siteOf(byId, to) !== site && at.inward.size > 0
      && [...at.inward].every(id => id.startsWith('^'));
    return out ? new Set() : at.inward;
  }
}
