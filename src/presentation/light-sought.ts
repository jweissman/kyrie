import { EntityIndex, ItemNames } from 'kyr-lang';
import { PlaceShelter } from '../place-shelter';
import { AimAnswer, type Answer } from './aim-answer';
import type { AimCase } from './aim-case';
import { AimInstead } from './aim-instead';
import { AimLeading, type AimLead } from './aim-lead';
import { AimLed } from './aim-led';
import { AimMeanwhile } from './aim-meanwhile';
import { CompanyLight } from './company-light';
import { CompanyRecall } from './company-recall';
import { DailyNeeds } from './daily-needs';
import type { Knowing } from './knowing';
import { Leaves } from './leaves';
import { Means } from './means';
import { PlayerRevision } from './player-revision';
import type { Candidate } from './promotion';
import { SellersKnown, type Priced, type Ware } from './sellers-known';
import type { Stand } from './stand';
import { Undertakings } from './undertakings';
import { WayPast } from './way-past';
import { Words } from './words';

// A light to be had of someone: whom, and the shop the company knows them to keep, or where it last saw them.
type Had = Ware & { at: string };
interface Sought { may: Had[]; dear?: Priced }
// The aim's way goes into the dark and the company has nothing to see by (CompanyLight): a light is the next step, from
// whoever it may yet have one of (SellersKnown), and the page says that a light is what is sought. Where one of them
// stands here, they are asked for it; else the gold goes to one. Where nobody would sell it one for the coin it has,
// that is said, with the price, and other work leads until the purse is fuller (as AimMeans.dear has it of a way in
// that wants something): two shops had been led to by turns, and neither asked (OR-12551).
export class LightSought {
  // For the reading of a place's rows (GlanceReading): whoever it is to be had of, and their shops.
  static of(campaign: Knowing['campaign'], screen: { place: { id: string } }): { sellers?: Set<string>; shops?: Set<string> } {
    const { may = [] } = this.sought(campaign, AimLeading.stand(campaign, screen)) ?? {};
    return may.length ? { sellers: new Set(may.map(s => s.seller)), shops: new Set(may.map(s => s.at)) } : {};
  }
  // What stands in the way of the aim followed where nobody known would sell a light for the coin there is.
  static dear(campaign: Knowing['campaign'], stand: Stand): string | undefined {
    const { may, dear } = this.sought(campaign, stand) ?? {};
    if (!may || may.length) { return undefined; }
    const dark = AimLed.dark.slice(0, -1), { byId } = EntityIndex.of(campaign.module.entities);
    if (!dear) { return `${dark}, nor the coin for a light.`; }
    const seller = Words.seller(byId.get(dear.seller)?.name ?? dear.seller);
    const kind = ItemNames.called(Means.item(campaign.catalog, dear.kind) ?? dear.kind);
    return `${dark}: ${seller} sells ${kind} at ${dear.price} coin, more than the company has.`;
  }
  // The talk here in which it is bought, or the way to whoever sells it.
  static step(c: AimCase): Answer | undefined {
    const { may = [] } = this.sought(c.campaign, c.stand.stand) ?? {};
    const ask = may.length ? c.open.find(x => x.kind === 'talk' && !x.barred && !!x.leaves?.dark) : undefined;
    if (ask) { return AimAnswer.interim(c.acts, DailyNeeds.lit(Leaves.word(ask, ask.leaves!.dark!)), AimLed.dark); }
    for (const { seller: who, at } of may) {
      const way = AimMeanwhile.to(c, { who, at });
      if (way) { return AimAnswer.interim(c.acts, this.called(c, way, at), AimLed.dark); }
    }
    const said = this.dear(c.campaign, c.stand.stand), told = said && AimInstead.said(c, said);
    return told ? AimMeanwhile.barred(c, { ...told, acts: AimMeanwhile.passing(c, told.acts) }) : undefined;
  }
  // The way there, said as what it is for where it goes to the shop itself; short of that, the line above says it.
  private static called(c: AimCase, way: Candidate, shop: string): Candidate {
    return c.to(way) === shop || way.choice === `travel:${shop}` ? DailyNeeds.lit(way) : way;
  }
  private static sought(campaign: Knowing['campaign'], stand: Stand): Sought | undefined {
    const aim = Undertakings.followed(campaign)?.id;
    return aim ? PlayerRevision.once({ campaign }, `light sought|${aim}|${stand.here}`,
      () => this.read(campaign, stand)) : undefined;
  }
  private static read(campaign: Knowing['campaign'], stand: Stand): Sought | undefined {
    const wares = CompanyLight.wares(campaign), lead = wares?.length ? AimLeading.of(campaign, stand) : undefined;
    if (!wares || !lead || !this.ahead(campaign, stand.here, lead)) { return undefined; }
    const at = new Map(wares.flatMap(({ seller }) => {
      const shop = CompanyRecall.shop(campaign, seller);
      return shop ? [[seller, shop] as const] : [];
    }));
    const known = wares.filter(s => at.has(s.seller)), { may, ...rest } = SellersKnown.of(campaign, known);
    return known.length ? { may: may.map(s => ({ ...s, at: at.get(s.seller)! })), ...rest } : undefined;
  }
  // Whether its way goes into the dark as far as the company knows, and no open way it knows goes there round it (from
  // a town to a farm, through the old workings or by the lane). The way out from under a roof or the ground to the open
  // wants no light, and what is asked of is the way on from there: s7's cleric, in the lit mouth of a barrow with a
  // dark stair above it, was to be told so of every errand he had in the town.
  private static ahead(campaign: Knowing['campaign'], here: string, lead: AimLead): boolean {
    const way = AimLeading.along(campaign, lead, here), end = way.at(-1);
    const dark = CompanyLight.shade(campaign, [here, ...way], lead.next);
    if (!dark || !end || lead.next.some(id => dark.has(id))) { return !!dark && lead.next.some(id => dark.has(id)); }
    const out = this.open(campaign, here) ? -1 : way.findIndex(id => this.open(campaign, id));
    return way.slice(out + 1).some(id => dark.has(id)) && (dark.has(end)
      || !WayPast.clear(campaign, way[out] ?? here, id => id === end, { shuns: this.into.bind(this, dark) }));
  }
  private static open(campaign: Knowing['campaign'], place: string): boolean {
    return PlaceShelter.of(campaign, place) === 'outdoors';
  }
  private static into(dark: ReadonlySet<string>, leg: { to: string }): boolean { return dark.has(leg.to); }
}
