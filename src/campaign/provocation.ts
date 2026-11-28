import type { Operator } from '../lang/module';

// The one an action's success sets on whoever does it (a challenge to single combat sets the knight on the one who
// calls it out; what is drawn out of the next room comes to be met where the company waits for it): the fight the
// action begins by the company's own choice, if it begins one.
export class Provocation {
  static of(action: Operator): string | undefined {
    const actor = action.bindings?.actor;
    return action.success.find(c => c.kind === 'assert' && c.call.name === 'assails' && c.call.args[1] === actor)
      ?.call.args[0] ?? action.success.find(c => c.kind === 'assert' && c.call.name === 'awaits'
      && c.call.args[0] === actor)?.call.args[1];
  }
  // The one an action's failure sets on whoever does it, where only failing it begins a fight (words to a band that
  // talks: a lie seen through, a warning that goes the wrong way, talk that gets nowhere and leaves no more patience):
  // the band, and whether it comes at once (else once its patience runs out, unless the company is gone). OR-2091: the
  // robbers' captain's parley had been led at an even chance, and failed, she killed a thief at one blow.
  static failing(action: Operator): { band: string; now: boolean } | undefined {
    const actor = action.bindings?.actor;
    if (!action.resolve || this.of(action)) { return undefined; }
    const now = this.set(action, 'assails', actor), later = now ? undefined : this.set(action, 'warned', actor);
    return now ? { band: now, now: true } : later ? { band: later, now: false } : undefined;
  }
  // Both, for one who reads what an act would bring on (ChoiceFight).
  static read(action: Operator): { foe?: string; failing?: { band: string; now: boolean } } {
    const foe = this.of(action), failing = foe ? undefined : this.failing(action);
    return { ...foe ? { foe } : {}, ...failing ? { failing } : {} };
  }
  // Who a failure asserts holds so toward the actor (assails, warned).
  private static set(action: Operator, name: string, actor?: string): string | undefined {
    return action.failure.find(c => c.kind === 'assert' && c.call.name === name && c.call.args[1] === actor)
      ?.call.args[0];
  }
}
