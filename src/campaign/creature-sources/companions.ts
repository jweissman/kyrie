import type { Band, BandSource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// Who of the player's company is a companion: everyone but the one who plays (the first); one who has left is not.
export class Companions implements BandSource {
  readonly where = 'companion';
  readonly writes = ['companion'];
  readonly creature = [];
  of({ actor, members, scope }: Band): Change[] {
    if (!actor.player) { return []; }
    const refs = members.map(c => scope.references.get(c.id)).filter((r): r is string => !!r);
    return [...refs.map((ref, i) => Written.held('companion', i > 0, ref)),
      ...scope.world.related('companion').filter(r => !refs.includes(r.args[0]!))
        .map(r => Written.held('companion', false, r.args[0]!))];
  }
}
