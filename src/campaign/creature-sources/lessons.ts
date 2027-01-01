import { Advancement } from '../../rules/advancement';
import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// The spells that each caster with a level's spell to spend may learn.
export class Lessons implements BandSource {
  readonly where = 'learnable';
  readonly writes = ['learnable'];
  readonly creature = ['advances', 'traits', 'hp', 'abilities', 'learnedAbilities', 'level', 'classId',
    'intelligence'];
  of(band: Band): Change[] { return Written.open(band, 'learnable', c => Advancement.learnable(c)); }
}
