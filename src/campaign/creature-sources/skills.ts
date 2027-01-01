import { Advancement } from '../../rules/advancement';
import type { Creature } from '../../creature';
import type { ItemCatalog } from '../../item-catalog';
import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// The skills that each of them with a development to spend could take up, of those the world names.
export class Skills implements BandSource {
  readonly where = 'skillOpen';
  readonly writes = ['skillOpen'];
  readonly creature = ['advances', 'hp', 'classId', 'conditions', 'backgroundId', 'professionId', 'skills', 'traits',
    'inventory'];
  of(band: Band): Change[] {
    const named = new Set(band.scope.capabilities.map(e => e.id));
    return Written.open(band, 'skillOpen', c => Skills.among(band.scope.catalog, c).filter(id => named.has(id)));
  }
  // Of those the rules have, whatever the world names (Redeclared reads it of a capability that a module adds).
  static among(catalog: ItemCatalog, c: Creature): string[] { return Advancement.teachable(catalog, c); }
}
