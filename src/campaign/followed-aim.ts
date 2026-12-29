import { ModuleWriter, type Change, type World } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';

// What the company follows among its aims, kept in the world as each act begins, for whatever is told of it there
// (people.kyr's intends). What is followed is the session's (Pursuit), and no rule could read it: with the way through
// the broken wall in gold on the page, "You tell Dayereth you have settled nothing yet" (returner-v3-3, P96; OR-13477).
// Before the act, as how far its check went is (Checks.margin), so that it is no part of what the act did.
export class FollowedAim {
  private static readonly relation = 'intends';
  static noted({ world, playerActor, following }: CampaignView): World {
    if (!playerActor || !world.relates(this.relation)) { return world; }
    const was = world.one(this.relation, playerActor), aim = following?.id;
    const change = aim ?? was;
    if (was === aim || !change) { return world; }
    const kept: Change = { kind: aim ? 'assert' : 'retract', call: ModuleWriter.call(this.relation, playerActor, change) };
    return world.apply([kept]);
  }
}
