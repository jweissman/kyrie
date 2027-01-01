import { PersonaFacts } from '../persona-facts';
import type { Band, BandSource } from './source';
import type { Change } from 'kyr-lang';

// Who each of the player's company is, by their twenty-six graded words (PersonaFacts).
export class PersonaWords implements BandSource {
  readonly where = 'persona';
  readonly writes = ['persona'];
  readonly revised = this.writes;
  readonly world = ['stationOf'];
  readonly creature = ['persona', 'gold', 'qualities', 'strength', 'dexterity', 'constitution', 'intelligence',
    'wisdom', 'charisma'];
  of({ actor, members, scope }: Band): Change[] {
    return actor.player ? PersonaFacts.of(scope.world, actor.id, members, scope.references) : [];
  }
}
