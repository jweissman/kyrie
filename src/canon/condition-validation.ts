import { Amounts } from '../rules/amounts';
import { Canon } from './canon';
import type { Condition, Dance } from '../rules/catalog-schema';

// What is wrong with a condition as its author wrote it (CanonValidation): a lifetime, a kind of harm, an armour or an
// ability it names that there is none of.
export class ConditionValidation {
  private static exclusion(stop: Condition['stopsSpell']) {
    if (stop === undefined) { return true; }
    if (typeof stop === 'number') { return Number.isInteger(stop) && stop >= 0 && stop <= 9; }
    const ids = Array.isArray(stop) ? stop : [stop];
    return ids.length > 0 && ids.every(id => typeof id === 'string' && !!Canon.abilities[id]?.spell);
  }
  // A dance's figures are each made of steps it has, no more of them than finish one, and give what there is to give.
  private static danced({ length, steps, figures }: Dance): boolean {
    const known = new Set(steps.map(s => s.id));
    return Number.isInteger(length) && length > 1 && known.size === steps.length && figures.length > 0
      && figures.every(f => f.of.length > 0 && f.of.length <= length && f.of.every(id => known.has(id))
        && f.gives.every(e => e.kind !== 'apply' || !!Canon.conditions[e.status]));
  }
  static of(c: Condition): string[] {
    const armours = Object.values(Canon.items).map(i => i.armor?.type);
    return [['persistent', 'encounter'].includes(c.lifetime) ? '' : `unknown lifetime ${c.lifetime}`,
      c.castingDC === undefined || c.castingDC === 'amount' || (Number.isSafeInteger(c.castingDC) && c.castingDC > 0)
        ? '' : 'invalid casting difficulty',
      !c.aura || (Canon.conditions[c.aura.effect.status] && Object.hasOwn(Canon.rules.saveKinds, c.aura.save)
        && Number.isInteger(c.aura.resistance) && c.aura.resistance > 0) ? '' : 'invalid alignment ward',
      !c.namedLimit || (Array.isArray(c.stopsSpell) && c.stopsSpell.every(id =>
        Canon.abilities[id]?.spell?.resistance)) ? '' : 'named immunities require resistible spells',
      !c.confined || c.modifiers.noActions && c.modifiers.untargetable ? '' : 'invalid confinement',
      !c.prevents || c.prevents.every(id => Canon.conditions[id]) ? '' : 'unknown prevented condition',
      c.blocksDescriptor === undefined || Object.values(Canon.abilities).some(a =>
        a.spell?.descriptors?.includes(c.blocksDescriptor!)) ? '' : 'unknown spell descriptor',
      !c.form?.breed || Canon.variations[c.form.breed]?.scores ? '' : 'form needs a breed with scores',
      !c.form?.movement || Canon.conditions[c.form.movement] ? '' : 'unknown form movement',
      this.exclusion(c.stopsSpell) ? '' : 'invalid spell exclusion',
      !c.supersedes || Canon.conditions[c.supersedes] ? '' : 'unknown lesser condition',
      c.missileWard === undefined || (Number.isInteger(c.missileWard) && c.missileWard > 0) ? '' : 'invalid missile ward',
      c.breakOnDamage === undefined || typeof c.breakOnDamage === 'boolean' ? '' : 'invalid release on damage',
      Object.values(c.fixes ?? {}).every(n => Number.isInteger(n) && n > 0) ? '' : 'invalid fixed score',
      c.spellSave === undefined || (Number.isInteger(c.spellSave) && c.spellSave > 0) ? '' : 'invalid spell save bonus',
      !c.pursuit || (c.stacking === 'source-refresh' && Number.isInteger(c.pursuit.attack)
        && (c.pursuit.damage ? Amounts.valid(Amounts.text(c.pursuit.damage)) : !!c.pursuit.hold)
        && (!c.pursuit.hold || ((c.pursuit.grapple || c.pursuit.push) && Canon.conditions[c.pursuit.hold]))
        && (!c.pursuit.stun || Canon.conditions[c.pursuit.stun.status])) ? '' : 'invalid pursuing force',
      !c.strike || (c.strike.when === 'melee-hit'
        && Canon.rules.damageTypes.includes(c.strike.damageType) && c.strike.amount
        && Amounts.valid(Amounts.text(c.strike.amount))) ? '' : 'invalid strike',
      !c.interposes || c.stacking === 'source-refresh' ? ''
        : 'a force hand needs a separate source per caster',
      c.weaponEnhancement === undefined || ([true, 'keen', 'disrupt', 'good', 'evil', 'lawful', 'chaotic']
        .includes(c.weaponEnhancement) && c.lifetime === 'persistent' && c.stacking === 'source-refresh') ? ''
        : 'a weapon enhancement must be persistent and refresh by source',
      !c.trigger || Canon.rules.damageTypes.includes(c.trigger) ? '' : `unknown trigger ${c.trigger}`,
      !c.turnedBy || (c.trigger && armours.includes(c.turnedBy)) ? ''
        : `turned by ${c.turnedBy}: no trigger to turn, or no armour of the kind`,
      !c.counters || Canon.conditions[c.counters] ? '' : `counters unknown condition ${c.counters}`,
      !c.dance || this.danced(c.dance) ? '' : 'invalid dance',
      !c.compel || Canon.abilities[c.compel] ? '' : `compels unknown ability ${c.compel}`].filter(Boolean);
  }
}
