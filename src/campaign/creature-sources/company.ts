import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// Which band is the player's.
export class Company implements BandSource {
  readonly where = 'company';
  readonly writes = ['company'];
  readonly creature = [];
  of({ actor }: Band): Change[] { return [Written.held('company', !!actor.player, actor.id)]; }
}
