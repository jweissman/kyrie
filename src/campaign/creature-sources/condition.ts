import { LevelDrain } from '../../rules/level-drain';
import { Conditions as ConditionSense } from '../../ports/conditions';
import type { Body } from './body';
import type { BodySource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// How each of them is: hurt, fallen, drained or dead, each where the world has a word for it.
export class Condition implements BodySource {
  readonly writes = ['needsCare', 'sorelyHurt', 'fallen', 'gearMelded', 'levelDrained', 'slain'];
  readonly corrects = ['woundsBound', 'bindingTried'];
  readonly revised = ['needsCare', 'sorelyHurt'];
  readonly creature = ['hp', 'maxHp', 'conditions'];
  each({ c, reference, band: { scope } }: Body): Change[] {
    const { hp, conditions } = c.state, max = c.base.maxHp;
    const states: [string, boolean][] = [
      // Hurt, or under something that does not help them: a torch's light is no wound (Odo had bound "the hurt" of a
      // company with nothing wrong but a lit torch: M21's playability list, PL-09).
      ['needsCare', hp < max || conditions.some(k => !ConditionSense.helps(k.id))],
      // And sorely hurt: what is worth an hour of somebody's care wherever they stand (roles.kyr).
      ['sorelyHurt', hp > 0 && ConditionSense.sorely(hp, max)], ['fallen', hp === 0],
      ['gearMelded', !!ConditionSense.breed(conditions)],
      // Wounds bound, or a try at binding them, hold only while they lie there (care.kyr's bind_wounds).
      ...hp > 0 ? [['woundsBound', false], ['bindingTried', false]] as [string, boolean][] : [],
      ['levelDrained', !!LevelDrain.levels(conditions)], ['slain', hp === 0 && conditions.some(s => s.id === 'slain')]];
    return states.filter(([name]) => scope.has.has(name)).map(([name, holds]) => Written.held(name, holds, reference));
  }
}
