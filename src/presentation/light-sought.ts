import { EntityIndex, ItemNames } from 'kyr-lang';
import { PlaceShelter } from '../place-shelter';
import type { Hand, Recourse } from '../process';
import { AimAnswer, type Answer } from './aim-answer';
import type { AimCase } from './aim-case';
import { AimInstead } from './aim-instead';
import { AimLeading } from './aim-lead';
import { AimLed } from './aim-led';
import { AimMeanwhile } from './aim-meanwhile';
import { AimRecourses } from './aim-recourses';
import { CompanyLight } from './company-light';
import { DailyNeeds } from './daily-needs';
import type { Knowing } from './knowing';
import { Leaves } from './leaves';
import { Means } from './means';
import type { Candidate } from './promotion';
import { VisitedPlaces } from './visited-places';
import { WayPast } from './way-past';
import { Words } from './words';

type Campaign = Knowing['campaign'];
// The aim's way goes into the dark and the company has nothing to see by: a light is the next step, from whoever it may
// yet have one of (the runtime's record: Recourses.light), and the page says that a light is what is sought. Where one
// of them stands here, they are asked for it; else the gold goes to one. Where nobody would sell it one for the coin it
// has, that is said, with the price, and other work leads until the purse is fuller (as AimMeans.dear has it of a way
// in that wants something): two shops had been led to by turns, and neither asked (OR-12551).
export class LightSought {
  // For the reading of a place's rows (GlanceReading): whoever it is to be had of, and their shops.
  static of(campaign: Campaign, screen: { place: { id: string } }):
    { sellers?: Set<string>; shops?: Set<string>; lamp?: string } {
    const hands = this.hands(AimRecourses.light(campaign, screen.place.id));
    const lamp = hands.find(h => h.kind)?.kind;
    return hands.length ? { sellers: new Set(hands.map(h => h.who)), shops: new Set(hands.map(h => h.at)),
      ...lamp ? { lamp } : {} } : {};
  }
  private static hands(at: Recourse | undefined): Hand[] {
    return at?.hand ? [at.hand, ...at.others ?? []] : [];
  }
  // What stands in the way of the aim followed where nobody known would sell a light for the coin there is.
  static dear(campaign: Campaign, { here }: { here: string }): string | undefined {
    return this.said(campaign, AimRecourses.light(campaign, here));
  }
  private static said(campaign: Campaign, at: Recourse | undefined): string | undefined {
    if (at?.why !== 'dear') { return undefined; }
    const dark = AimLed.dark.slice(0, -1), { byId } = EntityIndex.of(campaign.module.entities);
    if (!at.asks) { return `${dark}, nor the coin for a light.`; }
    const { seller: who, kind, price } = at.asks, seller = Words.seller(byId.get(who)?.name ?? who);
    const thing = ItemNames.called(Means.item(campaign.catalog, kind) ?? kind);
    return `${dark}: ${seller} sells ${thing} at ${price} coin, more than the company has.`;
  }
  // The talk here in which it is bought, or the way to whoever sells it.
  static step(c: AimCase): Answer | undefined {
    const { light } = c.stand, hands = this.hands(light);
    const ask = hands.length ? c.open.find(x => x.kind === 'talk' && !x.barred && !!x.leaves?.dark) : undefined;
    if (ask) { return AimAnswer.interim(c.acts, DailyNeeds.lit(Leaves.word(ask, ask.leaves!.dark!)), AimLed.dark); }
    for (const { who, at } of hands) {
      const way = AimMeanwhile.to(c, { who, at });
      if (way) { return AimAnswer.interim(c.acts, this.called(c, way, at), AimLed.dark); }
    }
    const said = this.said(c.campaign, light), told = said && AimInstead.said(c, said);
    return told ? AimMeanwhile.barred(c, { ...told, acts: AimMeanwhile.passing(c, told.acts) }) : undefined;
  }
  // The way there, said as what it is for where it goes to the shop itself; short of that, the line above says it.
  private static called(c: AimCase, way: Candidate, shop: string): Candidate {
    return c.to(way) === shop || way.choice === `travel:${shop}` ? DailyNeeds.lit(way) : way;
  }
  // The first place it knows to be dark that the aim's way goes into, where no open way it knows goes there round it
  // (from a town to a farm, through the old workings or by the lane). The way out from under a roof or the ground to
  // the open wants no light, and what is asked of is the way on from there: s7's cleric, in the lit mouth of a barrow
  // with a dark stair above it, was to be told so of every errand he had in the town.
  // Where the way is led by stages, the next of them too, from a place the company has been to (then): sent from the
  // adit's mouth for a light, a company had it forgotten one field off, and was led back to the mouth, five times
  // (OR-12987).
  static ahead(campaign: Campaign, here: string, then = true): string | undefined {
    const lead = AimLeading.of(campaign, AimLeading.stand(campaign, { place: { id: here } }));
    const way = lead ? AimLeading.along(campaign, lead, here) : [], end = way.at(-1);
    const dark = lead && CompanyLight.shade(campaign, [here, ...way], lead.next);
    const to = lead?.next.find(id => dark?.has(id));
    if (!dark || !end || to) { return to; }
    const been = then && end !== here && VisitedPlaces.of(campaign, campaign.playerActor ?? 'party').has(end);
    const out = this.open(campaign, here) ? -1 : way.findIndex(id => this.open(campaign, id));
    const into = way.slice(out + 1).find(id => dark.has(id)), from = way[out] ?? here;
    const round = !!into && !dark.has(end)
      && WayPast.clear(campaign, from, id => id === end, { shuns: this.into.bind(this, dark) });
    return round ? undefined : into ?? (been ? this.ahead(campaign, end, false) : undefined);
  }
  private static into(dark: ReadonlySet<string>, leg: { to: string }): boolean { return dark.has(leg.to); }
  private static open(campaign: Campaign, place: string): boolean {
    return PlaceShelter.of(campaign, place) === 'outdoors';
  }
}
