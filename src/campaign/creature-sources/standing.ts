import type { Body } from './body';
import type { BodySource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// Whose each of a band is, whether they are awake, and their level.
export class Standing implements BodySource {
  readonly writes = ['memberOf', 'awake', 'levelOf'];
  readonly creature = ['hp', 'conditions', 'level'];
  each({ c, ready, reference, band: { actor, scope } }: Body): Change[] {
    return [Written.held('memberOf', true, reference, actor.id), Written.held('awake', ready, reference),
      ...scope.measures.has('levelOf') ? [Written.measured('levelOf', c.base.level, reference)] : []];
  }
}
