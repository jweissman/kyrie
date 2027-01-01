import { Burden } from '../../rules/burden';
import type { Body } from './body';
import type { BodySource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// What each of them carries against what they can (see Burden).
export class Load implements BodySource {
  readonly where = 'carried';
  readonly writes = [];
  readonly corrects = ['carried', 'capacity'];
  readonly creature = ['inventory', 'conditions', 'traits', 'strength'];
  each({ c, reference, band: { scope } }: Body): Change[] {
    return [Written.measured('carried', Burden.load(scope.catalog, c), reference),
      Written.measured('capacity', Burden.capacity(scope.catalog, c), reference)];
  }
}
