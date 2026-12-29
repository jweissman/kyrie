import type { EffectContext } from '../effect-context';
import type { Effect } from 'kyr-lang';
import type { Creature, ConditionInstance } from '../creature';
import type { Fighter } from '../model';
import type { ItemCatalog } from '../item-catalog';
import type { WeaponProfile } from './fighting';
import { Conditions } from '../ports/conditions';

// A weapon spell borrows the carrier's clock and dispel rules. Its source is the particular blade or bow.
// Two identical blades can carry different spells. Only the weapon in hand lends its magic to a blow.
export class WeaponMagic {
  static binds(e: Effect): boolean {
    return e.kind === 'apply' && !!Conditions.of(e.status)?.weaponEnhancement;
  }
  static eligible(weapon?: WeaponProfile): boolean {
    return !!weapon?.instance && !weapon.natural && !weapon.tags?.includes('magic');
  }
  static bound(context: EffectContext, target: Fighter): EffectContext {
    const id = target.equipment?.weapon.instance;
    if (!id || !this.eligible(target.equipment.weapon)) { throw new Error('No ordinary weapon in hand'); }
    return { ...context, source: { id, kind: 'item' } };
  }
  static useful(c: Creature, catalog: ItemCatalog, id: string): boolean {
    if (Conditions.breed(c.state.conditions)) { return false; }
    const held = c.state.inventory?.find(i => i.equipped && catalog.get(i.definition).weapon);
    if (!held) { return false; }
    const weapon = { ...catalog.weapon(held.definition, undefined, held.material), instance: held.id };
    return this.eligible(weapon) && !c.state.conditions.some(s => s.source === weapon.instance && s.id === id);
  }
  static profile(f: Fighter, weapon: WeaponProfile): WeaponProfile {
    if (!weapon.instance) { return weapon; }
    let enhancement = 0;
    for (const s of f.statuses) {
      if (this.on(s, weapon.instance)) { enhancement = Math.max(enhancement, s.amount ?? 0); }
    }
    return enhancement ? { ...weapon, enhancement, tags: [...weapon.tags ?? [], 'magic'] } : weapon;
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
