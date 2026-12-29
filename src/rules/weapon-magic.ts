import type { EffectContext } from '../effect-context';
import type { Effect } from 'kyr-lang';
import type { Creature, ConditionInstance } from '../creature';
import type { Fighter } from '../model';
import type { ItemCatalog } from '../item-catalog';
import type { WeaponProfile } from './fighting';
import { Conditions } from '../ports/conditions';

const alignments = new Set(['good', 'evil', 'lawful', 'chaotic']);

// A weapon spell borrows the carrier's clock and dispel rules. Its source is the particular blade or bow.
// Two identical blades can carry different spells. Only the weapon in hand lends its magic to a blow.
export class WeaponMagic {
  static binds(e: Effect): boolean {
    return e.kind === 'apply' && !!Conditions.of(e.status)?.weaponEnhancement;
  }
  static eligible(weapon: WeaponProfile | undefined, id: string, held: readonly ConditionInstance[]): boolean {
    if (!weapon?.instance || weapon.natural) { return false; }
    const rule = Conditions.of(id)?.weaponEnhancement;
    if (rule === true) { return !weapon.tags?.includes('magic'); }
    if (rule === 'keen') { return ['piercing', 'slashing'].includes(weapon.type); }
    if (rule === 'disrupt') { return !weapon.missile; }
    return !!rule && !weapon.tags?.some(tag => alignments.has(tag)) && !held.some(s =>
      s.source === weapon.instance && alignments.has(String(Conditions.of(s.id)?.weaponEnhancement)));
  }
  static bound(context: EffectContext, target: Fighter, status: string): EffectContext {
    const id = target.equipment?.weapon.instance;
    if (!id || !this.eligible(target.equipment.weapon, status, target.statuses)) {
      throw new Error('No eligible weapon in hand');
    }
    return { ...context, source: { id, kind: 'item' } };
  }
  static useful(c: Creature, catalog: ItemCatalog, id: string): boolean {
    if (Conditions.breed(c.state.conditions)) { return false; }
    const held = c.state.inventory?.find(i => i.equipped && catalog.get(i.definition).weapon);
    if (!held) { return false; }
    const weapon = { ...catalog.weapon(held.definition, undefined, held.material), instance: held.id };
    return this.eligible(weapon, id, c.state.conditions)
      && !c.state.conditions.some(s => s.source === weapon.instance && s.id === id);
  }
  static profile(f: Fighter, weapon: WeaponProfile): WeaponProfile {
    if (!weapon.instance) { return weapon; }
    let result = weapon;
    for (const s of f.statuses) {
      if (s.source !== weapon.instance) { continue; }
      const rule = Conditions.of(s.id)?.weaponEnhancement;
      if (!rule) { continue; }
      if (rule === true) {
        result = { ...result, enhancement: Math.max(result.enhancement ?? 0, s.amount ?? 0) };
      } else if (rule === 'keen') { result = { ...result, keen: true }; }
      else if (rule === 'disrupt') {
        if (s.casterLevel && s.amount) {
          result = { ...result, disruption: { level: s.casterLevel, difficulty: s.amount } };
        }
      } else { result = { ...result, tags: [...result.tags ?? [], rule] }; }
    }
    return result.enhancement ? { ...result, tags: [...result.tags ?? [], 'magic'] } : result;
  }
  static carried(s: ConditionInstance, carrier: Creature): boolean {
    return !!carrier.state.inventory?.some(item => this.on(s, item.id));
  }
  static on(s: ConditionInstance, id: string): boolean {
    return s.source === id && !!Conditions.of(s.id)?.weaponEnhancement;
  }
  // A handoff preserves the item, the caster and the unspent duration.
  static move(id: string, from: Creature, to?: Creature) {
    from.state.conditions = from.state.conditions.filter(s => {
      if (!this.on(s, id)) { return true; }
      to?.state.conditions.push(s);
      return false;
    });
  }
}
