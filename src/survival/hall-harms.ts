import type { CombatEvent, Fighter } from '../model';
import { HallNames } from './hall-names';
import { HallRules } from './hall-rules';
import type { Harms, Place } from './hall-types';

// What the hall knows of a blow that the rules do not: what it was struck with, which way it went, and the bolt that
// brought it, if one did; and how many squares it throws whoever it meets, past what its harm does. lit: what set
// alight that which burns them; deep: how deep its cold goes, where that is not one.
export interface Struck { with?: string; way?: Place; bolt?: number; back?: number;
  lit?: string; deep?: number }

// The one record of a blow that did harm (OR-14333): whose it was and on whom, with what, which way, how much of what
// they had it took, and whether they fell by it. Whoever draws a blow needs nothing else.
export class HallHarms {
  // Of what the rules have said, in order; on: who was struck, by their name.
  static of(events: readonly CombatEvent[], on: (id: string) => Fighter | undefined,
    { with: what, way, bolt }: Struck): Harms[] {
    return events.flatMap((e, i) => {
      const whom = e.type === 'damage' && e.amount > 0 ? on(e.target) : undefined;
      if (e.type !== 'damage' || !whom) { return []; }
      const last = !events.slice(i + 1).some(o => o.type === 'damage' && o.target === e.target);
      // A wound is its own, whatever was struck in the same moment, and goes no way.
      const wound = e.actor === HallNames.wound;
      return [{ kind: 'harms', who: e.target, by: e.actor, with: wound ? e.actor : what ?? e.actor, harm: e.amount,
        had: e.hp + e.amount, most: whom.maxHp, kills: last && !HallRules.up(whom), ...way && !wound && { way },
        ...bolt !== undefined && { bolt } }];
    });
  }
}
