import type { CampaignView } from '../campaign-view';
import { PresenterNode } from './presenter-graph';
import { EntityIndex, ModuleWriter, type World } from 'kyr-lang';
import { KnownWays } from './known-ways';
import { PlayerRevision } from './player-revision';
import { VisitedPlaces } from './visited-places';
import type { Screen } from './screen-types';
import type { Ware } from './sellers-known';
import { Ways } from '../process';

// What the company has to see by: where none of it carries a light or has one going, the kinds of thing that light
// (for one who sells it: Affordances.served), and the ways from here into somewhere unlit, which lead nowhere it can
// do anything (a lone ranger whose candle had burned down was led down into the dark cellar and back up, four times:
// the laboratory's lost turns).
export class CompanyLight {
  // way: the first of the known way from here to the nearest place that answers (KnownWays.first), for lit.
  static of(campaign: CampaignView, screen: Screen, way?: (to: (id: string) => boolean) => string | undefined):
    { unlit?: Set<string>; dark?: Set<string>; lit?: string } {
    const without = this.without(campaign);
    if (!without) { return {}; }
    const { w } = without, lights = this.lights(w);
    // Only from somewhere lit: in the dark already, the way out is through it (fled to the undercroft with the candle
    // gone, the way up toward Mik had not been gold: the laboratory's lost turns).
    const dark = new Set(screen.dark ? [] : [...screen.exits.map(e => e.destination.id).filter(id => this.unlit(w, id)),
      ...this.found(campaign, screen, w)]);
    // In the dark already, the first of the known way to the nearest place the company can see in again (OR-590: on
    // seed c3 the candle burned out in the undercroft, and the walk went on from room to room under the town, the
    // drain, the rat-runs, the nest, the charnel passage, never led up toward the town where a light is sold).
    const toward = screen.dark ? way?.(id => id !== screen.place.id && !this.unlit(w, id)) : undefined;
    return { unlit: lights, ...dark.size ? { dark } : {}, ...toward ? { lit: toward } : {} };
  }
  // Everyone who sells a kind of thing that lights, for a company that carries none; none for one that does. (A kind of
  // the catalog is kept on a shelf; a good of the module's own, sold.)
  static wares(campaign: CampaignView): Ware[] | undefined {
    const without = this.without(campaign);
    if (!without) { return undefined; }
    const { w } = without, lights = this.lights(w);
    const sold = [...campaign.module.initial.flatMap(c => (c.kind === 'set' && c.call.name === 'shelf' ? [c.call] : [])),
      ...w.relates('sells') ? w.related('sells') : []];
    return sold.filter(({ args }) => lights.has(args[1]!)).map(({ args }) => ({ seller: args[0]!, kind: args[1]! }));
  }
  private static lights(w: World): Set<string> { return new Set(w.related('lightsUp').map(r => r.args[0]!)); }
  // The sites to set out for that the company has been in and found dark: with no light left, led down from the town to
  // one's court and out again, three trips and nothing new in the last (OR-12188).
  private static found(campaign: CampaignView, screen: Screen, w: World): string[] {
    return [...screen.around ?? [], ...screen.destinations ?? []].map(d => d.id)
      .filter(id => this.darkened(campaign, w, id));
  }
  // Whether a place is a site that the company has been in and found dark.
  private static darkened(campaign: CampaignView, w: World, site: string): boolean {
    const { byId } = EntityIndex.of(campaign.module.entities);
    return byId.get(site)?.space?.kind === 'site' && this.sunk(campaign, w).some(id => KnownWays.within(byId, id, site));
  }
  // The dark places it has been in.
  private static sunk(campaign: CampaignView, w: World): readonly string[] {
    return PlayerRevision.once({ campaign }, 'been in the dark', () =>
      [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')].filter(id => this.unlit(w, id)));
  }
  // Where the company knows it to be dark, from somewhere it can see and with nothing to see by: wherever it has been;
  // of a way it would go, what it has stood a step from too; and of where that goes, a site found dark (OR-12551).
  static shade(campaign: CampaignView, way: readonly string[], to: readonly string[]): ReadonlySet<string> | undefined {
    const without = this.without(campaign);
    if (!without || Ways.dark(without.w, without.party)) { return undefined; }
    const { w } = without, been = VisitedPlaces.of(campaign, without.party);
    return new Set([...this.sunk(campaign, w), ...to.filter(id => this.darkened(campaign, w, id)),
      ...way.filter((id, i) => i > 0 && been.has(way[i - 1]!) && this.unlit(w, id))]);
  }
  // In the dark with nothing to see by, what would be somewhere to see again; none where it can see, or has a light.
  static wanted(campaign: CampaignView, here: string): ((id: string) => boolean) | undefined {
    const without = this.without(campaign);
    return without && Ways.dark(without.w, without.party) ? this.seen.bind(this, without.w, here) : undefined;
  }
  // The world to look for a light in, where there is such a thing as a light and the company carries none.
  private static without(campaign: CampaignView): { w: World; party: string } | undefined {
    const w = campaign.world, party = campaign.playerActor;
    return party && w.relates('lightsUp') && w.relates('ownedItem') && !this.carried.of(w, party)
      ? { w, party } : undefined;
  }
  private static seen(w: CampaignView['world'], here: string, id: string): boolean {
    return id !== here && !this.unlit(w, id);
  }
  private static unlit(w: CampaignView['world'], place: string): boolean { return w.test(ModuleWriter.call('unlit', place)); }
  // A flame, a light-bearing charm, or a lamp and its fuel in any two packs.
  // Ownership and membership are read by owner. The price or stock of a shop
  // can change the way to a light without changing whether one is in hand.
  private static readonly carried = new PresenterNode<string, boolean>('light in hand', {
    read: CompanyLight.supplied,
  });
  private static supplied(w: World, party: string): boolean {
    const kinds = new Set<string>();
    for (const member of w.relatedTo('memberOf', party)) {
      const id = member.args[0]!;
      if (w.relates('brings') && w.test(ModuleWriter.call('brings', id, 'light'))) { return true; }
      for (const item of w.relatedTo('ownedItem', id)) {
        const kind = w.one('itemKind', item.args[0]!);
        if (!kind) { continue; }
        if (w.related('lightsUp', kind).length) { return true; }
        kinds.add(kind);
      }
    }
    return w.relates('burns') && w.related('burns').some(b => kinds.has(b.args[0]!) && kinds.has(b.args[1]!));
  }
}
