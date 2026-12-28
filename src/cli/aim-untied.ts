import { KyrObjectives, type Objective, type Predicate } from 'kyr-lang';
import { Undertakings } from '../presentation/undertakings';
import type { AimGone } from '../session/aim-succession';

// Why nothing was followed after an aim ended, in one line, and what the author would write to tie one to it: one end
// (until …) shared by the two (OR-12937). Told only that nothing tied them, an author had tried twenty times.
export class AimUntied {
  // on: the first aim of its story there was to go on into, and more, whether there were others.
  static of(ended: Objective, { arisen, held }: AimGone): { why: string; on?: Objective; more: boolean } {
    const [own, before] = [arisen, held].map(aims =>
      aims.filter(o => o.id !== ended.id && Undertakings.story(o.id) === Undertakings.story(ended.id)));
    const could = own!.length ? own! : before!, n = arisen.length;
    const why = !n ? 'no aim arose with its going'
      : n === 1 ? 'the one aim that arose with its going is of another story'
        : `${n} aims arose with its going, and nothing says which of them is next`;
    return { why, ...could[0] ? { on: could[0] } : {}, more: could.length > 1 };
  }
  // The end the aim ended would have for it to go on into another: that one's. It is held while what it is held while
  // now, which has its own end denied in it already (Objective, until). None where the other's author does not say what
  // it is for.
  static end(on: Objective): Predicate | undefined { return on.until ?? KyrObjectives.denied(on); }
}
