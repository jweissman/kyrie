import { EntityIndex } from 'kyr-lang';
import { Lights, Sellers } from '../process';
import { Acquaintance } from './acquaintance';
import { ItemUses } from './item-uses';
import type { Knowing } from './knowing';
import { PlayerRevision } from './player-revision';
import type { Screen } from './screen-types';
import { Words } from './words';

type Campaign = Knowing['campaign'];
// What a company with nothing to see by lacks, and where that is to be had: of a lamp it carries dry, its oil; else any
// light. A lantern taken up in the cisterns' doorway had been answered "No light." there and in every dark room after,
// with no word that it was dry (OR-14229); and the dark had sent a company to "a chandler's or a general store" in a
// town that had neither. A shop is named only where the company knows somebody to keep one that sells it.
export class LightHad {
  // Stood in the dark; or with the dark ahead, of a dry lamp alone: the rest is the aim's to say (LightSought). Nor
  // where no way out can be taken: no shop is within reach of a prison (OR-7923).
  static said(campaign: Campaign, screen: Screen, ahead: boolean): string[] {
    const kinds = screen.dark || ahead ? Lights.wanted(campaign) : undefined;
    if (!kinds || Lights.diesHere(campaign) || !screen.exits.some(e => !e.blocked)) { return []; }
    const lamp = ItemUses.dry(screen.items) ? screen.items.find(i => !!i.fuel) : undefined;
    if (!lamp) { return screen.dark ? this.light(campaign, screen, kinds) : []; }
    const { catalog } = campaign, name = Words.bare(catalog.get(lamp.kind).name.toLowerCase());
    const oil = ItemUses.burnt(catalog, lamp.fuel!), shop = this.shop(campaign, screen, new Set([lamp.fuel!]));
    return shop ? [`The ${name} is dry: ${oil} is sold ${shop}.`]
      : [`The ${name} is dry, and you have no ${oil} to fill it.`, ...this.light(campaign, screen, kinds)];
  }
  private static light(campaign: Campaign, screen: Screen, kinds: ReadonlySet<string>): string[] {
    const shop = this.shop(campaign, screen, kinds);
    return shop ? [`A light is cheap ${shop}.`] : [];
  }
  // The shop first led to for it (Recourses.sold), by its name.
  private static shop(campaign: Campaign, { place }: Screen, kinds: ReadonlySet<string>): string | undefined {
    const known = new Acquaintance(PlayerRevision.of(campaign), place.id);
    const { may, known: all } = Sellers.of(campaign, Lights.sold(campaign, kinds), known);
    const at = (may[0] ?? all.find(s => !s.refused))?.at;
    const { byId } = EntityIndex.of(campaign.module.entities);
    return !at ? undefined : at === place.id ? 'here' : `at ${byId.get(at)?.name ?? at}`;
  }
}
