import type { Campaign } from './campaign';
import { type Objective, ModuleWriter } from 'kyr-lang';

// Of the places an aim is pursued toward (Objective … toward a, b), those where what advances it could be done now,
// the company there (OR-8040: "Earn your living … hire on at the store, or split wood at the house" had led to the
// store alone, and in the dark, the store's hire refused, the gold had led to a store that would not take the company
// on while the wood waited to be split). Read from the world as it stands with the company set at each place in turn:
// the acts that advance the aim (schemas: the presentation's AimAdvances) that the world would then offer there.
// Where none or every one is open now, every place the author named.
export class AimPlaces {
  static open(campaign: Campaign, o: Objective, schemas: ReadonlySet<string>): readonly string[] {
    const toward = o.toward ?? [];
    if (toward.length < 2 || !schemas.size) { return toward; }
    const open = toward.filter(p => this.can(campaign, p, schemas));
    return open.length ? open : toward;
  }
  // Whether an act that advances the aim would be offered with the company at the place.
  private static can(campaign: Campaign, place: string, schemas: ReadonlySet<string>): boolean {
    const actor = campaign.playerActor, world = campaign.world, here = actor && world.one('at', actor);
    if (!actor || !here) { return true; }
    const there = here === place ? world : world.apply([
      { kind: 'retract', call: ModuleWriter.call('at', actor, here) },
      { kind: 'assert', call: ModuleWriter.call('at', actor, place) }]);
    return campaign.operators.applicable(there, actor, new Set(schemas)).length > 0;
  }
}
