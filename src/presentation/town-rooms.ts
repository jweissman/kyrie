import { type Entity, EntityIndex } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';

// A town's rooms, found once for the module's places (again where they grow): every room of the world had been
// walked up through its places for every page in a town, to find the town's (OR-863).
export class TownRooms {
  private static readonly towns = new WeakMap<Map<string, Entity>, Map<string, ReadonlySet<string>>>();
  static of(campaign: CampaignView, town: string): ReadonlySet<string> {
    const index = EntityIndex.of(campaign.module.entities), { byId } = index;
    const towns = this.towns.get(byId) ?? new Map<string, ReadonlySet<string>>();
    this.towns.set(byId, towns);
    let rooms = towns.get(town);
    if (!rooms) {
      rooms = new Set([...index.held(town)].filter(id => byId.get(id)!.type === 'place'
        && byId.get(id)!.space?.kind === 'room'));
      towns.set(town, rooms);
    }
    return rooms;
  }
}
