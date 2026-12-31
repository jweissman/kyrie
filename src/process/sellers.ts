import type { World } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Shelf } from '../campaign/shelf';
import { SpareFinds, type Find } from '../campaign/spare-finds';
import { Companions } from './companions';

// A kind of thing, and one who sells it.
export interface Ware { readonly seller: string; readonly kind: string }
export type Priced = Ware & { readonly price: number };
// What the company knows of buying something of somebody: where they keep shop, whether it has met them, whether they
// will not deal with it, and the price, once it is known.
export interface Dealing { readonly at: string; readonly met: boolean; readonly refused: boolean;
  readonly price?: number }
type Known = Ware & Dealing;
// Whom the company may yet have something of, among those who sell it, as far as it knows (OR-12551). With no light and
// no coin, s7's cleric was led out of the ship-store to the shop for one, and out of the shop to the ship-store, by
// turns: from each, the other was where a light is sold.
// - One it has met whose price is more than it has, who has none left, or who will not deal with it is passed over,
//   until the purse, the shelf or their mind has changed. Before it has met them the price is not known, and is
//   learned there; but with no coin at all there is nothing to go for.
// - Where one of the rest stands beside the company, they are asked, and no other is gone to.
export class Sellers {
  // What one of them has of a kind for sale, thing by thing, as a lot of it is bought (Shelf).
  static shelf(world: World, seller: string, form: string): string[] { return Shelf.of(world, seller, form); }
  // And the other way: all the company found that a buyer takes in one act, with the coin for each (SpareFinds, which
  // the act itself goes by).
  static finds(campaign: CampaignView, buyer: string): Find[] {
    return SpareFinds.of(campaign, campaign.playerActor ?? 'party', buyer);
  }
  // The things and kinds that an act of some story asks for by name (SpareFinds).
  static storied(campaign: CampaignView): ReadonlySet<string> { return SpareFinds.storied(campaign.module); }
  // Of those it knows to keep shop somewhere (known). dear: the cheapest of those that are too dear for it, at the
  // price it knows.
  static of({ world: w, playerActor = 'party' }: Pick<CampaignView, 'world' | 'playerActor'>, wares: readonly Ware[],
    by: { dealing(ware: Ware): Dealing | undefined }): { known: Known[]; may: Known[]; dear?: Priced } {
    const purse = w.measures('quantity') ? Companions.purse(w, playerActor) : Infinity;
    const known = wares.flatMap(ware => {
      const deal = by.dealing(ware);
      return deal ? [{ ...ware, ...deal }] : [];
    });
    const deals = known.filter(d => !d.refused);
    const may = purse <= 0 ? [] : deals.filter(({ price, met }) => (price === undefined ? !met : price <= purse));
    const here = w.one('at', playerActor), about = may.filter(d => w.one('at', d.seller) === here);
    const [dear] = deals.flatMap(({ seller, kind, price = 0 }) => (price > purse ? [{ seller, kind, price }] : []))
      .toSorted((a, b) => a.price - b.price);
    return { known, may: about.length ? about : may, ...dear ? { dear } : {} };
  }
}
