import { ItemCatalog } from './item-catalog';
import { Bestiary } from './ports/bestiary';
import { Conditions } from './ports/conditions';
import { SpellModes } from './rules/spell-modes';
import type { EffectContext } from './effect-context';
import type { ArenaAbility } from 'kyr-lang';
import type { Fighter } from './model';

// An animal melds the wearer's gear. The pack still owns the blade and any enchantment
// continues to run against its instance. A fresh projection can recover both from the creature alone.
export class FormAttacks {
  static source(actor: Fighter | undefined, spell: string) {
    if (!SpellModes.summit(spell)) { return; }
    const held = actor?.statuses.find(s => Conditions.of(s.id)?.form);
    if (held) { held.shapechange = spell; }
  }
  // A new body under the same casting retains its clock, caster and dispel group.
  static change(ability: ArenaAbility, target: string, context: EffectContext) {
    const { actor, turn, events } = context, spell = SpellModes.change(ability.id);
    const held = actor?.statuses.find(s => s.shapechange === spell && s.remaining > 0);
    const effect = ability.effects[0];
    if (!spell || !actor || actor.id !== target || !held || effect?.kind !== 'apply'
      || held.id === effect.status || actor.cooldowns[spell]) {
      throw new Error('Cannot change body now');
    }
    events.push({ type: 'action', turn, command: { actor: actor.id, ability: ability.id, target } },
      { type: 'expire', turn, actor: held.id, target, detail: held.id });
    held.id = effect.status;
    actor.cooldowns[spell] = 1;
    this.refresh(actor);
    events.push({ type: 'status', turn, actor: actor.id, target, detail: held.id, amount: held.remaining });
    return { outcome: 'success' as const, actor: actor.id, source: actor.id, targets: [target], mana: 0 };
  }
  static refresh(f: Fighter, catalog?: ItemCatalog) {
    const breed = Conditions.breed(f.statuses);
    const form = breed && Bestiary.variations[breed];
    if (!form || !form.attacks?.length) {
      if (f.stowed) { f.equipment = f.stowed; delete f.stowed; }
      return;
    }
    // The first kind of blow is primary, including repeats. Keep the subject's own training.
    // Borrow the consequences of a hit, including a wound's delayed dose. Keep the subject's attack bonus.
    const book = catalog ?? ItemCatalog.canon, primary = form.attacks[0];
    const routine = form.attacks.map(id => ({
      ...book.body(id, form), ...id !== primary ? { secondary: true as const } : {},
    }));
    f.stowed ??= f.equipment;
    f.equipment = { body: f.stowed.body, weapon: routine[0]!, routine, armorAc: 0,
      hooks: {}, modifiers: f.stowed.carried ?? {} };
  }
}
