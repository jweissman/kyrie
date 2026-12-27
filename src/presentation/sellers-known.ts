import { CompanySenses } from './company-senses';
import { Knowing } from './knowing';

// A kind of thing, and one who sells it.
export interface Ware { seller: string; kind: string }
export type Priced = Ware & { price: number };
// Whom the company may yet have something of, among those who sell it, as far as it knows (OR-12551). With no light and
// no coin, s7's cleric was led out of the ship-store to the shop for one, and out of the shop to the ship-store, by
// turns: from each, the other was where a light is sold.
// - One it has met whose price is more than it has, who has none left, or who will not deal with it is passed over,
//   until the purse, the shelf or their mind has changed. Before it has met them the price is not known, and is
//   learned there; but with no coin at all there is nothing to go for.
// - Where one of the rest stands beside the company, they are asked, and no other is gone to.
// dear: the cheapest of those that are too dear for it, at the price it knows.
export class SellersKnown {
  static of(campaign: Knowing['campaign'], wares: readonly Ware[]): { may: Ware[]; dear?: Priced } {
    const purse = Knowing.coin(campaign, campaign.playerActor ?? 'party') ?? Infinity;
    const deals = wares.filter(s => !CompanySenses.refused(campaign, s.seller))
      .map(s => ({ ...s, price: CompanySenses.priced(campaign, s) }));
    const may = purse <= 0 ? [] : deals.filter(({ seller, price }) =>
      (price === undefined ? !CompanySenses.met(campaign, seller) : price <= purse));
    const here = Knowing.here(campaign) ?? '', about = CompanySenses.standing(campaign, may.map(s => s.seller)).get(here);
    const [dear] = deals.filter((s): s is Priced => (s.price ?? 0) > purse).toSorted((a, b) => a.price - b.price);
    return { may: about ? may.filter(s => about.includes(s.seller)) : may, ...dear ? { dear } : {} };
  }
}
