import { Repertoire } from './repertoire';
import type { ConditionInstance } from '../creature';

// A flame in hand is one: a lantern lit puts out the candle that burned, a torch the lantern (cold play 5, CL-38: a
// candle and a lantern burning at once). A flame is a condition that grants one (candlelit, torchlit, lamplit); a
// light conjured is not.
export class Flames {
  // Those a status put on would put out: every other flame, where it is one.
  static out(statuses: readonly ConditionInstance[], status: string): ConditionInstance[] {
    return this.is(status) ? statuses.filter(s => s.id !== status && this.is(s.id)) : [];
  }
  // Whether a condition is a light carried and nothing more: whether a fight is in the dark is asked apart from it.
  static light(id: string): boolean {
    const c = Repertoire.given.statuses()[id];
    return !!c?.grants?.includes('light') && !Object.keys(c.modifiers).length;
  }
  // Whether it is nothing but what it lets its bearer do about the world, a light among them: old letters read, a lock
  // opened, themselves gone by. No fight asks any of them (CombatChecks: whether one frightens, or keeps to a spell).
  // A fight reckoned with one is the fight without it: a cleric who read the marks on a wall, and an hour later could
  // not, had been two companies more, each fight of the page played out again for each (OR-13453).
  static idle(id: string): boolean {
    const c = Repertoire.given.statuses()[id];
    return !!c?.grants?.length && c.lifetime === 'persistent' && !Object.keys(c.modifiers).length && !c.hooks;
  }
  private static is(id: string): boolean { return !!Repertoire.given.statuses()[id]?.grants?.includes('flame'); }
}
