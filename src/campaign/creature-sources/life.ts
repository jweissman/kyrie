import { JoinedLives } from '../joined-lives';
import { Body } from './body';
import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// Whether a band can act, and whether it is dead. Alive by its bodies in the company too (OR-8744, OR-10070); able by
// its own alone: one gone into the company acts as the company's.
export class Life implements BandSource {
  readonly writes = ['able', 'dead'];
  readonly creature = ['hp', 'conditions'];
  readonly world = ['joinedAs'];
  of({ actor, members, joined }: Band): Change[] {
    return [Written.held('able', members.some(c => Body.ready(c)), actor.id),
      Written.held('dead', !JoinedLives.alive(actor, members, joined), actor.id)];
  }
}
