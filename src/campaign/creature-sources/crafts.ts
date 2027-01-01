import { CharacterFacts } from '../../rules/character-facts';
import type { Creature } from '../../creature';
import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// The kinds of work the company's people have done, for those who do the same work to know them by.
export class Crafts implements BandSource {
  static readonly kinds = ['wild', 'roads', 'mechanisms', 'shadows', 'healing', 'faith', 'learning', 'earth', 'arms',
    'water', 'stage', 'trade', 'court', 'margins'];
  readonly where = 'craft';
  readonly writes = ['craft'];
  readonly creature = ['backgroundId'];
  of({ actor, members }: Band): Change[] {
    const done = Crafts.done(members);
    return actor.player ? Crafts.kinds.map(k => Written.held('craft', done.has(k), actor.id, `craft_${k}`)) : [];
  }
  static done(members: readonly Creature[]): Set<unknown> {
    return new Set(members.map(c => c.backgroundId && CharacterFacts.given.background(c.backgroundId)?.kind)
      .filter(Boolean));
  }
}
