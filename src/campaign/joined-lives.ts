import { EntityIndex, type World } from 'kyr-lang';
import type { CreatureStore } from '../creature-store';
import type { Creature } from '../creature';
import type { CampaignActor } from './definition';

// A group with none of its own left whose people joined a company (Membership: joinedAs): their bodies in it, which
// its life is read by (CreatureFacts.group). Its members gone into the company had left it none, and it was said dead
// while they travelled with the company (the oubliette's yard told Aled hanged from his wheel as he stood in it, the
// owner, 13 December). A body laid to rest and gone from the store is no life.
export class JoinedLives {
  static of(world: World, actor: CampaignActor, store: CreatureStore): Creature[] {
    if (actor.members.length || !world.relates('joinedAs')) { return []; }
    const index = EntityIndex.of(world.module.entities);
    return world.related('joinedAs').flatMap(f => {
      const body = f.args[1] === actor.id ? index.byId.get(f.args[0]!)?.creatureId : undefined;
      return body ? JoinedLives.peek(store, body) : [];
    });
  }
  private static peek(store: CreatureStore, id: string): Creature[] {
    try { return [store.peek(id)]; } catch { return []; }
  }
}
