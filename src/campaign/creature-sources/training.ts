import { Advancement } from '../../rules/advancement';
import { SpellModes } from '../../rules/spell-modes';
import type { Body } from './body';
import type { BodySource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// What each of them could be taught now, of the abilities that the world names.
export class Training implements BodySource {
  readonly where = 'canTrain';
  readonly writes = ['canTrain'];
  readonly creature = ['hp', 'conditions', 'experience', 'abilities', 'learnedAbilities', 'specialistId', 'classId',
    'traits'];
  each(body: Body): Change[] {
    const { c, ready, learned, band: { scope } } = body;
    // A spell only by one who casts spells of its tradition: a ranger is not taught a wizard's bolt.
    const tradition = Advancement.specialist(c)?.spellAccess?.tradition;
    return Written.whole(body, 'canTrain', ready && c.state.experience >= 20 ? scope.declared.filter(a =>
      !SpellModes.base(a.id) && !learned.includes(a.id) && (!a.spell || a.spell.tradition === tradition))
      .map(a => a.id) : []);
  }
}
