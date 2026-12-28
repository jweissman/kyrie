import { World, ModuleWriter, type Operator } from 'kyr-lang';
import type { CombatEvent } from '../model';

// Bounded direct perception: present and awake at the attempt, alive at commit, not a participant. No hearsay.
// Who fell on whom is kept as it was (OR-12681): a company set upon (assails, spent only once the fight is told) is
// seen to be attacked, and its own blows are seen as an attack only where it chose the fight.
export class Witnesses {
  private static members(world: World, group: string) {
    return world.related('memberOf').filter(r => r.args[1] === group)
      .map(r => world.module.entities.find(e => e.id === r.args[0])?.creatureId);
  }
  private static holds(world: World, relation: string, ...args: string[]): boolean {
    return world.relates(relation) && world.test(ModuleWriter.call(relation, ...args));
  }
  // Whether a blow of the one's told on the other.
  private static hurt(world: World, events: CombatEvent[], by: string, on: string): boolean {
    const strikers = this.members(world, by), struck = this.members(world, on);
    return events.some(e => e.type === 'damage' && strikers.includes(e.actor) && struck.includes(e.target));
  }
  static record(before: World, after: World, action: Operator, events: CombatEvent[]): World {
    if (!after.module.relations.some(r => r.name === 'witnessedAttack') || action.resolve?.name !== 'combat'
      || !action.actor) { return after; }
    const actor = action.actor, opponent = action.resolve.args[0]!;
    const setUpon = this.holds(before, 'assails', opponent, actor);
    if (!this.hurt(before, events, actor, opponent) && !(setUpon && this.hurt(before, events, opponent, actor))) {
      return after;
    }
    const location = before.one('at', actor);
    if (!location) { return after; }
    const fell = setUpon ? [opponent, actor] : [actor, opponent];
    return after.apply(this.by(before, after, location).filter(w => w !== actor && w !== opponent)
      .map(w => ({ kind: 'assert', call: ModuleWriter.call('witnessedAttack', w, ...fell) })));
  }
  // Who stood at a place as a thing was done there, awake then and up still.
  static by(before: World, after: World, place: string): string[] {
    return before.module.entities.filter(e => e.type === 'group' && this.holds(before, 'at', e.id, place)
      && !this.holds(before, 'asleep', e.id) && [before, after].every(w => this.holds(w, 'able', e.id))).map(e => e.id);
  }
}
