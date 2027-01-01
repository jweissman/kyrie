import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// A band's coin: what its members' purses come to (CreaturePurse writes back what the world takes of it, or gives).
export class Coin implements BandSource {
  readonly writes = ['quantity'];
  readonly creature = ['gold'];
  of({ actor, members }: Band): Change[] {
    return [Written.measured('quantity', members.reduce((sum, c) => sum + c.state.gold, 0), actor.id, 'gold')];
  }
}
