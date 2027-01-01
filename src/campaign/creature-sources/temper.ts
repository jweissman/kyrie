import { CharacterFacts, Counted } from '../creature-rules';
import { CreatureDeclared } from '../creature-declared';
import { MovingSounds } from '../moving-sounds';
import { Tempers, type Tempered } from '../tempers';
import type { Band, BandSource } from './source';
import { EntityIndex, type Change } from 'kyr-lang';

// How a band meets the company, and in what words (Tempers): by the kind its members are all of, and as it is spoken
// of; and by what it is told of from the next place (BandSounds).
export class Temper implements BandSource {
  readonly where = 'warning';
  readonly writes = ['temperament'];
  readonly corrects = ['warning', 'onslaught', 'flinch', 'withdraw', 'sign', 'gives', 'liesLow'];
  readonly revised = this.corrects;
  readonly creature = ['raceId', 'variations'];
  readonly world = ['peaceable', 'state', 'lurks', 'beside'];
  of(band: Band): Change[] {
    const { world } = band.scope;
    return Tempers.of(world, Temper.tempered(band), Tempers.words(world.module, CreatureDeclared.afresh));
  }
  // Its kind as it is made: a starving rat "will not wait to be sure of you" (BP-04), a rat is wary. And how it is
  // spoken of: as many ("the wolves come at you"), by number, or by name: one great rat called "the rats under the
  // corn-store" is spoken of as they are named ("the rats … is here … stands its ground": M19-149). By the name alone,
  // not what is said after it: "the cave spider, spiders in the dark" had come on as many do. One who is of a people is
  // someone, not something: not "it stands its ground" (a robbers' captain).
  private static tempered({ actor, members, scope: { world, catalog } }: Band): Tempered {
    const kinds = new Set(members.map(c => catalog.temperament([c.raceId, ...c.variations ?? []].join('/'))));
    const [kind] = kinds, name = EntityIndex.of(world.module.entities).byId.get(actor.id)?.name.split(', ')[0] ?? '';
    const peoples = CharacterFacts.given.ancestries(), folk = members.some(c => Object.hasOwn(peoples, c.raceId));
    const [first] = members;
    const species = first && catalog.isSpecies(first.raceId) ? catalog.creature(first.raceId) : undefined;
    return { group: actor.id, ...kind && kinds.size === 1 ? { kind } : {}, type: species?.type, folk,
      moves: species && MovingSounds.of(species),
      number: members.length > 1 || Counted.several(name) ? 'many'
        : folk ? 'person' : 'one' };
  }
}
