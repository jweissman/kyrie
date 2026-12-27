import { type Objective, EntityIndex, ItemNames } from 'kyr-lang';
import { Acquaintance } from './acquaintance';
import type { AimLead } from './aim-lead';
import { AimLeads } from './aim-leads';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { Itineraries } from './itinerary';
import { Knowing } from './knowing';
import { Means } from './means';
import { PlayerRevision } from './player-revision';
import type { Stand } from './stand';
import { Undertakings } from './undertakings';
import { Words } from './words';
import { Processes, Sellers, type Ware } from '../process';

type Read = Pick<PlayerRevision, 'campaign'>;
type Kept = Ware & { at: string };
// What someone the aim waits on is to have, and the company has none of (the herbs for a fevered child): whom it may
// yet have it of for the coin it has, and where it knows it to grow. Where nobody known would sell it for that, and it
// grows nowhere known, the page says what is wanted, who sells it and the price, and other work leads until there is
// the coin, as for a light (LightSought) and for what a way in wants (AimMeans.dear). With one coin, and herbs at two
// and at three, each shop had been led to once, and then the green said that nothing there would further the aim
// (OR-12552).
export class SupplySought {
  // Whoever it is to be had of, and their shops, and where it grows: the aim's own places (AimPlaces); where it grows
  // alone, with none of them known to sell it for the coin there is. One who will not deal with the company is gone to
  // all the same, to be brought round (OR-12491).
  static places({ campaign }: Read, def: Objective): string[] {
    const near = AimLeads.shelf(campaign, def), kept = this.kept({ campaign }, near);
    const wild = this.growing({ campaign }, def);
    const purse = Knowing.coin(campaign, campaign.playerActor ?? 'party') ?? 0;
    if (wild.length && !kept.some(s => CompanySenses.asks(campaign, s) <= purse)) { return wild; }
    const known = new Set(this.sellers({ campaign }, kept).may.map(s => s.seller));
    const out = new Set(kept.filter(s => !known.has(s.seller) && !CompanySenses.refused(campaign, s.seller))
      .map(s => s.seller));
    const shops = near.filter(s => !s.by || !out.has(s.by)).flatMap(s => [s.by, s.at].flatMap(x => x ?? []));
    return [...new Set([...wild, ...shops])];
  }
  // The aim's step, come to whoever is to have it: where it is to be had, been there before or not.
  static lead({ campaign }: Read, stand: Stand, def: Objective): AimLead | undefined {
    const { byId } = EntityIndex.of(campaign.module.entities);
    const next = this.places({ campaign }, def).filter(id => id !== stand.here && !!byId.get(id)?.space);
    return next.length ? { aim: def.id, source: 'toward', next } : undefined;
  }
  // What stands in the way of the aim followed where it is to be had of nobody.
  static dear({ campaign }: Read): string | undefined {
    const def = Undertakings.followed(campaign), near = def ? AimLeads.shelf(campaign, def) : [];
    const [first] = this.kept({ campaign }, near);
    if (!def || !first || this.places({ campaign }, def).length) { return undefined; }
    const { dear } = this.sellers({ campaign }, this.kept({ campaign }, near)), of = dear ?? first;
    const wants = `Your aim wants ${ItemNames.called(Means.item(campaign.catalog, of.kind) ?? of.kind)}`;
    const seller = Words.seller(EntityIndex.of(campaign.module.entities).byId.get(of.seller)?.name ?? of.seller);
    return dear ? `${wants}, which ${seller} sells at ${dear.price} coin: more than the company has.`
      : `${wants}, sold at ${CompanySenses.label(campaign, first.at)}, and the company has no coin for it.`;
  }
  private static sellers({ campaign }: Read, kept: readonly Kept[]): ReturnType<typeof Sellers.of> {
    return Sellers.of(campaign, kept, new Acquaintance(PlayerRevision.of(campaign), Knowing.here(campaign) ?? ''));
  }
  private static kept({ campaign }: Read, near: ReturnType<typeof AimLeads.shelf>): Kept[] {
    return near.flatMap(({ thing, by, at }) => {
      const kind = Knowing.kind(campaign, thing);
      return by && kind ? [{ seller: by, kind, at }] : [];
    });
  }
  // Where it grows that the company has been, or has been told of.
  private static growing({ campaign }: Read, def: Objective): string[] {
    const { byId } = EntityIndex.of(campaign.module.entities), recall = CompanyRecall.of(campaign);
    const told = Itineraries.country(campaign).told;
    return Processes.of(campaign, def).waitsOn.supply.grown
      .filter(id => byId.get(id)?.space?.kind === 'room' && (recall.been(id) || told.includes(id)));
  }
}
