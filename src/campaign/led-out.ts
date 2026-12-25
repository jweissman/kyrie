import { ModuleWriter, ObservationText, type World } from 'kyr-lang';
import type { ActConsequence } from '../record/act-consequence';
import { PlaceShelter } from '../place-shelter';

// Whoever the company leads up out of the deep into the open air (OR-11201; the impatient presser of 24 December,
// impatient-presser-v3-5, P86 to P108: Gilbert Thorne, his leg broken, was led eight rooms out of the old workings and
// into the wood with no line that he came, and the player took him for lost). Read from the two worlds, as one left
// behind is (ActConsequences): the company stood under the ground and stands under the sky, and whoever followed it
// there (following) stands with it here. One of the company itself has their face on every page, and is not said.
export class LedOut {
  static of(company: string, before: World, after: World): ActConsequence[] {
    const from = before.relates('following') && before.one('at', company), to = after.one('at', company);
    if (!from || !to || PlaceShelter.of(before, from) !== 'underground' || PlaceShelter.of(after, to) !== 'outdoors') {
      return [];
    }
    return before.related('following').map(r => r.args as [string, string]).filter(([who, whom]) => whom === company
      && before.one('at', who) === from && after.one('at', who) === to
      && this.holds(after, 'following', who, company) && !this.holds(after, 'dead', who)).map(([who]) => ({ kind: 'led-out' as const, who, name: ObservationText.label(after, who),
      ...this.holds(after, 'hobbled', who) ? { lame: true as const } : {}, handled: 'told' as const }));
  }
  private static holds(w: World, relation: string, ...args: string[]): boolean {
    return w.relates(relation) && w.test(ModuleWriter.call(relation, ...args));
  }
}
