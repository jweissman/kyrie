import { ModuleWriter, ObservationText, type Change, type World } from 'kyr-lang';
import type { ActConsequence } from '../record/act-consequence';

// What the putting on of one thing took off (OR-11207; the wanderer of 24 December, wanderer-v3-1, P77 to P80: the
// Wick put on took off Aphrodite, the card chosen for its bargain at the making, and the page said "In use" of the
// Wick alone; the player and the judge both blamed the Wick for what the card's going cost). Read from the act's own
// change: a thing no longer worn by whoever put on another in the act, and theirs still. One taken off by itself is
// told by the act that takes it off.
export class PutBy {
  static of(changes: readonly Change[], members: ReadonlySet<string>, after: World): ActConsequence[] {
    const worn = changes.filter(c => c.call.name === 'wearing' && members.has(c.call.args[1] ?? ''));
    const on = new Set(worn.filter(c => c.kind === 'assert').map(c => c.call.args[1]!));
    return worn.filter(c => c.kind === 'retract' && on.has(c.call.args[1]!)
      && after.test(ModuleWriter.call('ownedItem', c.call.args[0]!, c.call.args[1]!)))
      .map(c => ({ kind: 'put-by' as const, thing: c.call.args[0]!, name: ObservationText.label(after, c.call.args[0]!),
        by: c.call.args[1]!, handled: 'told' as const }));
  }
}
