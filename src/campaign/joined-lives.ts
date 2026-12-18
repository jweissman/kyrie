import { EntityIndex, type World } from 'kyr-lang';
import type { CreatureStore } from '../creature-store';
import type { Creature } from '../creature';
import type { CampaignActor } from './definition';
import { RuleConstants } from '../ports/rule-constants';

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
  // Whether the group lives, by its bodies (or, with none of its own, by theirs in the company). One of the company
  // down is not dead (OR-10070): fallen and not slain, they are still to be tended, so the world holds dead only for
  // the killed (a foe at no hit point is; one of the company, when the care rules slay them). An observation reading
  // dead had told Aled Hale hanged from his wheel while he lay down in the company, "Tend Aled Hale" the gold.
  static alive(_actor: CampaignActor, members: readonly Creature[], joined: readonly Creature[]): boolean {
    // The company itself is dead when none of it stands: a company all down has no one to tend it (an ending on the
    // company dead, test/ending). Who is down within a company that stands is held down, still to be tended.
    const bodies = members.length ? members : joined, tended = !members.length;
    const slain = RuleConstants.combat.ids.slain;
    return bodies.some(c => c.state.hp > 0 || (tended && !c.state.conditions.some(s => s.id === slain)));
  }
  private static peek(store: CreatureStore, id: string): Creature[] {
    try { return [store.peek(id)]; } catch { return []; }
  }
}
