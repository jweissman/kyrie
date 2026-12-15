import { Creatures } from '../ports/creatures';
import { Conditions } from '../ports/conditions';
import type { Condition } from './catalog-schema';

// The conditions a kind of harm sets off (a condition's trigger: Orsino's non-lethal damage of that kind), by their
// own names, in order: found once a kind, not at every blow; kept by the installation's own conditions, so that two
// campaigns in one process each set off theirs (they had been kept for the process by whichever asked first, OR-8702:
// test/small/harm-triggers-installed).
export class HarmTriggers {
  private static readonly kept = new WeakMap<object, Map<string, [string, Condition][]>>();
  static of(type: string): [string, Condition][] {
    const statuses = Creatures.statuses;
    let kept = this.kept.get(statuses);
    if (!kept) { kept = new Map(); this.kept.set(statuses, kept); }
    let found = kept.get(type);
    if (!found) {
      found = Object.entries(statuses).filter(([id, c]) => c.trigger === type && Conditions.resolve(id) === id);
      kept.set(type, found);
    }
    return found;
  }
}
