import { ObservationText, type Operator } from 'kyr-lang';
import type { CombatEvent } from '../model';
import type { ActConsequence, Held, Thing } from './act-consequence';

// What a record's consequences leave its tellers to say: those the engine tells, by their kinds, and what the act's own
// words name of them.
export class ConsequencesRead {
  // What is the engine's to tell: those told (not covered), less a thing taken by a resolution's gain (Items.take),
  // told by that event's own line: none is told twice.
  static untold(consequences: readonly ActConsequence[], events: readonly CombatEvent[]): ActConsequence[] {
    const told = new Set(events.flatMap(e => e.type === 'gain' && e.item ? [e.item] : []));
    return consequences.filter(c => c.handled === 'told' && !(c.kind === 'acquired' && 'item' in c
      && told.has(c.item)));
  }
  // What the act's own words name ("{spent} is used up."), by the entities its Result (or Otherwise, or the words told
  // in their place) refers to: a thing of these that comes or goes is covered by the author's sentence.
  static said(action: Operator, success: boolean): string[] {
    const texts = [success ? action.report : action.otherwise, ...(action.told ?? []).filter(t => !t.failed === success)
      .map(t => t.text)];
    return texts.flatMap(t => t ? ObservationText.names(t) : []);
  }
  // Of those, what its line names (Typed's names): not a thing the words it was told in left out, which the engine
  // tells.
  static named(action: Operator, event: { result: string; consequences?: readonly ActConsequence[] }): string[] {
    return this.said(action, event.result === 'success').filter(n => !event.consequences?.some(c => 'item' in c
      && c.item === n && c.handled === 'told'));
  }
  static thing(this: void, c: ActConsequence): c is Thing { return 'item' in c; }
  static held(this: void, c: ActConsequence): c is Held { return 'of' in c; }
}
