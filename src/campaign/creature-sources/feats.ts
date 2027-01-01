import { Advancement } from '../../rules/advancement';
import { DeclaredChoices } from '../declared-choices';
import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// The feats that each of them with one to take may choose.
export class Feats implements BandSource {
  readonly where = 'featOpen';
  readonly writes = ['featOpen'];
  readonly creature = ['advances', 'hp', 'classId', 'level', 'traits'];
  of(band: Band): Change[] {
    return Written.open(band, 'featOpen', c => DeclaredChoices.of(band.scope.world.module, 'feat', Advancement.feats(c)));
  }
}
