import { Amounts } from '../rules/amounts';
import { Canon } from './canon';
import type { Condition } from '../rules/catalog-schema';

// What is wrong with a condition as its author wrote it (CanonValidation): a lifetime, a kind of harm, an armour or an
// ability it names that there is none of.
export class ConditionValidation {
  static of(c: Condition): string[] {
    const armours = Object.values(Canon.items).map(i => i.armor?.type);
    return [['persistent', 'encounter'].includes(c.lifetime) ? '' : `unknown lifetime ${c.lifetime}`,
      !c.strike || (['melee-hit', 'grapple'].includes(c.strike.when)
        && Canon.rules.damageTypes.includes(c.strike.damageType) && c.strike.amount
        && Amounts.valid(Amounts.text(c.strike.amount))) ? '' : 'invalid strike',
      (!c.interposes && c.strike?.when !== 'grapple') || c.stacking === 'source-refresh' ? ''
        : 'a force hand needs a separate source per caster',
      !c.weaponEnhancement || (c.lifetime === 'persistent' && c.stacking === 'source-refresh') ? ''
        : 'a weapon enhancement must be persistent and refresh by source',
      !c.trigger || Canon.rules.damageTypes.includes(c.trigger) ? '' : `unknown trigger ${c.trigger}`,
      !c.turnedBy || (c.trigger && armours.includes(c.turnedBy)) ? ''
        : `turned by ${c.turnedBy}: no trigger to turn, or no armour of the kind`,
      !c.counters || Canon.conditions[c.counters] ? '' : `counters unknown condition ${c.counters}`,
      !c.compel || Canon.abilities[c.compel] ? '' : `compels unknown ability ${c.compel}`].filter(Boolean);
  }
}
