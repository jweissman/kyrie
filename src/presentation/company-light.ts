import type { CampaignView } from '../campaign-view';
import { EntityIndex, type World } from 'kyr-lang';
import { KnownWays } from './known-ways';
import { PlayerRevision } from './player-revision';
import { VisitedPlaces } from './visited-places';
import type { Screen } from './screen-types';
import { Lights, Ways } from '../process';

// What the company has to see by: where none of it carries a light or has one going, the kinds of thing that light
// (for one who sells it: Affordances.served), and the ways from here into somewhere unlit, which lead nowhere it can
// do anything (a lone ranger whose candle had burned down was led down into the dark cellar and back up, four times:
// the laboratory's lost turns).
export class CompanyLight {
  // way: the first of the known way from here to the nearest place that answers (KnownWays.first), for lit.
  static of(campaign: CampaignView, screen: Screen, way?: (to: (id: string) => boolean) => string | undefined):
    { unlit?: ReadonlySet<string>; dark?: Set<string>; lit?: string } {
    const without = this.without(campaign);
    if (!without) { return {}; }
    const { w, lights } = without;
    // Only from somewhere lit: in the dark already, the way out is through it (fled to the undercroft with the candle
    // gone, the way up toward Mik had not been gold: the laboratory's lost turns).
    const out = screen.exits.map(e => e.destination.id);
    const dark = new Set(screen.dark ? [] : [...out.filter(id => Lights.unlit(w, id)),
      ...this.found(campaign, screen, w)]);
    // In the dark already, the first of the known way to the nearest place the company can see in again (OR-590: on
    // seed c3 the candle burned out in the undercroft, and the walk went on from room to room under the town, the
    // drain, the rat-runs, the nest, the charnel passage, never led up toward the town where a light is sold).
    const toward = screen.dark ? way?.(id => id !== screen.place.id && !Lights.unlit(w, id)) : undefined;
    return { unlit: lights, ...dark.size ? { dark } : {}, ...toward ? { lit: toward } : {} };
  }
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
      [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')].filter(id => Lights.unlit(w, id)));
  }
  // Where the company knows it to be dark, from somewhere it can see and with nothing to see by: wherever it has been;
  // of a way it would go, what it has stood a step from too; and of where that goes, a site found dark (OR-12551).
  static shade(campaign: CampaignView, way: readonly string[], to: readonly string[]): ReadonlySet<string> | undefined {
    const without = this.without(campaign);
    if (!without || Ways.dark(without.w, without.party)) { return undefined; }
    const { w } = without, been = VisitedPlaces.of(campaign, without.party);
    return new Set([...this.sunk(campaign, w), ...to.filter(id => this.darkened(campaign, w, id)),
      ...way.filter((id, i) => i > 0 && been.has(way[i - 1]!) && Lights.unlit(w, id))]);
  }
  // In the dark with nothing to see by, what would be somewhere to see again; none where it can see, or has a light.
  static wanted(campaign: CampaignView, here: string): ((id: string) => boolean) | undefined {
    const without = this.without(campaign);
    return without && Ways.dark(without.w, without.party) ? this.seen.bind(this, without.w, here) : undefined;
  }
  // The world to look for a light in, where there is such a thing as a light and the company carries none (Lights).
  private static without(campaign: CampaignView): { w: World; party: string; lights: ReadonlySet<string> } | undefined {
    const { world: w, playerActor: party } = campaign, lights = Lights.wanted(campaign);
    return party && lights ? { w, party, lights } : undefined;
  }
  private static seen(w: World, here: string, id: string): boolean { return id !== here && !Lights.unlit(w, id); }
}
