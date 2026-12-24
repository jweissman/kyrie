import type { Opening } from '../../src/presentation/prologue';
import type { PlaySession } from '../../src/session/play-session';

// The first place, gone on to from the opening's pages (OR-11021): what they told, which it leaves out, held while
// nothing has been done in it. Gone on from what came of the answer on the road, the place is come to for the first
// time and told so, its first goal with it: told again as the answer's own frame, it had said nothing of itself and
// no goal, for every life that answered whoever it met.
export class FirstPlace {
  private opened?: Opening;
  private before?: Opening;
  // What the frame told now leaves out: its opening's, where one is told with it, else what was told before this place.
  apart(told: Opening | undefined): Opening | undefined {
    this.opened = told ?? this.opened;
    return told ?? this.before;
  }
  // Whether the company stands at the page of what came of its answer on the road.
  static answered({ focus }: PlaySession): boolean { return focus.kind === 'opening' && !!focus.answered; }
  // Whether it has gone on from there into the place.
  come(session: PlaySession, answered: boolean): boolean {
    if (!answered || session.focus.kind !== 'place') { return false; }
    this.before = this.opened;
    return true;
  }
  // Something done in it.
  acted(): void { this.before = undefined; }
  forget(): void { this.opened = this.before = undefined; }
}
