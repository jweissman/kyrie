import { Crafts } from './crafts';
import type { Band, BandSource } from './source';
import { Written } from './written';
import { Earned, type Change } from 'kyr-lang';

// The surfaces that the player's company has earned (Earned): asserted once earned, never retracted. Some are earned by
// where it stands (a library), and so it is asked again when the company has moved.
export class Surfaces implements BandSource {
  readonly where = 'earned';
  readonly writes = ['earned'];
  readonly revised = this.writes;
  readonly again = 'place';
  readonly creature = ['level', 'traits', 'backgroundId'];
  readonly world = ['library', 'cameWith'];
  of({ actor, members, scope }: Band): Change[] {
    if (!actor.player) { return []; }
    // The first of them is whoever plays, whose own level is what the map of the land comes by (OR-11254).
    return Earned.now(scope.world, actor.id, { learning: Crafts.done(members).has('learning'),
      level: Math.max(0, ...members.map(c => c.base.level)), own: members[0]?.base.level ?? 0,
      perks: members.flatMap(c => c.traits ?? []) }).map(s => Written.held('earned', true, actor.id, s));
  }
}
