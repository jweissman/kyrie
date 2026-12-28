import { KyrObjectives, type Objective, type Predicate } from 'kyr-lang';
import { Undertakings } from '../presentation/undertakings';
import type { AimGone } from '../session/aim-succession';

// Why nothing was followed after an aim ended, in one line, and what the author would write to tie one to it: that it
// is the next step (after …), or one end (until …) for the two (OR-12937). Told nothing, an author had tried twenty
// times.
export class AimUntied {
  // on: the first aim of its story that arose with its going. One held already is none: an errand done is over, and
  // what else its story asks was never its next step.
  static of(ended: Objective, { arisen }: AimGone): { why: string; on?: Objective } {
    const story = Undertakings.story(ended.id), n = arisen.length;
    const on = arisen.find(o => Undertakings.story(o.id) === story);
    const why = !n ? 'no aim arose with its going'
      : n === 1 ? 'the one aim that arose with its going is of another story'
        : `${n} aims arose with its going, and nothing says which of them is next`;
    return { why, ...on ? { on } : {} };
  }
  // The end the aim ended would have for it to go on into another: that one's. It is held while what it is held while
  // now, which has its own end denied in it already (Objective, until). None where the other's author does not say what
  // it is for.
  static end(on: Objective): Predicate | undefined { return on.until ?? KyrObjectives.denied(on); }
}
