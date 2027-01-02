import type { World } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { ExploredPlaces } from './explored-places';

// How what stands out of doors is seen to stand, by whoever is anywhere in the same arena (ExploredPlaces.abroad), each
// by its name within its module: read from the world as it is, so that it is the same after a load and after a journey.
export class SeenAbroad {
  static now({ world, playerActor = 'party' }: Pick<CampaignView, 'world' | 'playerActor'>):
    { abroad?: Record<string, string> } {
    return this.of(world, world.one('at', playerActor) ?? '');
  }
  static of(world: Pick<World, 'one'>, place: string): { abroad?: Record<string, string> } {
    const all = ExploredPlaces.abroad(place).flatMap(id => {
      const state = world.one('state', id);
      return state ? [[ExploredPlaces.local(id), state.split('__').at(-1)!]] : [];
    });
    return all.length ? { abroad: Object.fromEntries(all) as Record<string, string> } : {};
  }
}
