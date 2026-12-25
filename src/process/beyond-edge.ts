import { Earned, EntityIndex } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';
import type { ProcessSource, ProcessView } from './process-view';

// An aim that lies wholly past the edge of the company's own hex, before the map of the land is had. No way out of the
// hex is to be taken without the map (Crossing), so nothing the company did could bring such an aim on: it is told of,
// as anything heard is, and held only once the map is had (the owner, 24 December: "you can't cross without world map";
// DR-409, OR-11254). One rule for every author's aim, read from where its places lie, and declared by nobody. An aim
// with any of its places within the hex, or on no hex at all, is held as it ever was.
export class BeyondEdge {
  private constructor(private readonly campaign: ProcessSource, private readonly home: string) {}
  // None where the map is had, or the country is drawn in no hexes, or the company stands on none and has stood on
  // none.
  static of(campaign: ProcessSource): BeyondEdge | undefined {
    const company = campaign.playerActor ?? 'party';
    if (!campaign.module.charts || Earned.of(campaign.world, company).includes('the_map')) { return undefined; }
    const home = this.home(campaign, company);
    return home === undefined ? undefined : new BeyondEdge(campaign, home);
  }
  // Whether an aim, by its process, lies wholly past the edge.
  holds(aim: ProcessView): boolean {
    const at = BeyondEdge.places(this.campaign, aim).map(p => HexBoundary.hex(this.campaign.module, p));
    return at.length > 0 && at.every(hex => hex !== undefined && hex !== this.home);
  }
  // The hex the company is of: where it stands, or, on no hex (a hold under the hill, a ship's deck), the one it has
  // been about, which it cannot have left.
  private static home({ module, world }: ProcessSource, company: string): string | undefined {
    const here = world.one('at', company), hex = here && HexBoundary.hex(module, here);
    if (hex || !world.relates('been')) { return hex; }
    for (const b of world.related('been', company)) {
      const been = HexBoundary.hex(module, b.args[1]!);
      if (been) { return been; }
    }
    return undefined;
  }
  // The places an aim is about: its own, where whoever and whatever it is about are, and where it leads.
  private static places({ module, world }: ProcessSource, aim: ProcessView): string[] {
    const byId = EntityIndex.of(module.entities).byId, to = aim.target.routeTo;
    return [...new Set([...aim.about, ...to ? [to] : []].flatMap(id =>
      byId.get(id)?.type === 'place' ? id : world.one('at', id) ?? []))];
  }
}
