import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import { AimAside } from './aim-aside';
import type { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { TownFirst } from './town-first';
import { Undertakings } from './undertakings';
import { VisitedPlaces } from './visited-places';

type Campaign = Knowing['campaign'];
interface Aim { id: string; places?: string[] }

// The company home in a town, and where it has been since it was last there: of two aims it holds, the one that leads
// somewhere else comes before the one that leads back to where it has just been (DR-652). Kite's mage, home from
// Winebridge with a crown out of its toll-hall, was sent back there for its rats, and once more to smoke it out, the
// way into Battlegate held all the while; and talirawe's cleric, up out of the deep under the church, was offered the
// deep again and never the mill (30 December, OR-13903).
export class Homecoming {
  // How far off work may lie and still come before what leads back, in minutes: there and home again in a day.
  static readonly near = 240;
  // Whether a place is in a town, out of the ruins and the woods that are its ground (TownFirst).
  static streets(campaign: Campaign, place: string): boolean {
    return TownFirst.streets(this.line(campaign, place));
  }
  // Whether the last move the company made took it out of a town's streets. Told by the last field, on its way home, of
  // the room of glass, a company had not put it off by going in (OR-14075).
  static out(campaign: Campaign, here: string): boolean {
    const from = VisitedPlaces.trail(campaign).at(-2);
    return !!from && this.streets(campaign, from) && !this.streets(campaign, here);
  }
  // The sites and towns the company has been in since it was last in this town; none, out of one.
  static from(campaign: Campaign, here: string): ReadonlySet<string> {
    const been = new Set<string>();
    if (!campaign.playerActor || !this.streets(campaign, here)) { return been; }
    const town = this.area(campaign, here), trail = VisitedPlaces.trail(campaign);
    let out = false;
    for (const place of trail.toReversed()) {
      const area = this.area(campaign, place), home = area === town && this.streets(campaign, place);
      if (home && out) { break; }
      out ||= !home;
      if (!home && area) { been.add(area); }
    }
    return been;
  }
  // Whether an aim held goes to one of those.
  static back(campaign: Campaign, from: ReadonlySet<string>, aim: Aim): boolean {
    return from.size > 0 && this.goes(campaign, aim).some(id => from.has(id));
  }
  // The sites and towns an aim held goes to: that of the place it is about, and that of its next step, which may be
  // for whoever would go there with the company ("find Avice", past the haulers, went by a mage in the shop).
  static goes(campaign: Campaign, { id, places }: Aim): string[] {
    return [places?.[0], AimAside.whither(Undertakings.as(campaign, id))]
      .flatMap(to => (to && this.area(campaign, to)) ?? []).filter((x, i, all) => all.indexOf(x) === i);
  }
  // Whether it goes no further off, by a way the company knows, than there and home again in a day.
  static within(campaign: Campaign, here: string, aim: string): boolean {
    const to = AimAside.whither(Undertakings.as(campaign, aim));
    const way = to && KnownWays.way(campaign, here, id => id === to, { able: true });
    return !!way && way.minutes <= this.near;
  }
  // The site a place is in, else its town.
  static area(campaign: Campaign, place: string): string | undefined {
    const line = this.line(campaign, place);
    return ['site', 'settlement'].flatMap(kind => line.find(e => e.space?.kind === kind)?.id ?? [])[0];
  }
  private static line(campaign: Campaign, place: string): Entity[] {
    return Spatial.ancestry(EntityIndex.of(campaign.module.entities).byId, place);
  }
}
