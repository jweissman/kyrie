import type { ArenaAbility } from 'kyr-lang';
import { Conditions } from '../ports/conditions';
import { AbilityIndex } from './ability-index';
import { Repertoire } from './repertoire';

// What an ability is outside a fight, read from its effects: one of two kinds a field takes (FieldUse, which casts
// them), and what a caster's first spells are weighed by (FirstHand).
export class OutsideFight {
  // A healing, a cleansing, a lasting ward; or a raising of the dead as themselves (Raise Dead, Resurrection: not one
  // that raises them as something else, animate_dead's undead).
  static safe(id: string): boolean {
    const ability = OutsideFight.of(id);
    return !!ability && OutsideFight.mends(ability);
  }
  private static of(id: string): ArenaAbility | undefined {
    return AbilityIndex.find(Repertoire.given.abilities(), id);
  }
  private static mends(ability: ArenaAbility): boolean {
    return ability.effects.every(e => ((['heal', 'remove'].includes(e.kind) && e.target === 'ally'
      || (e.kind === 'remove' && e.dispel && e.target === 'creature')
      || (e.kind === 'apply' && Repertoire.given.statuses()[e.status]?.lifetime === 'persistent' && e.target === 'ally')) && !e.save
      || (e.kind === 'revive' && e.target === 'dead ally' && !e.traits?.length)));
  }
  // A spell that takes those it is cast at out of what they were doing (asleep, held), and nothing else: castable at a
  // band outside a fight (CF-03), where a blow-by-blow effect would end with the moment (see Items.use).
  static hostile(id: string): boolean {
    const ability = OutsideFight.of(id);
    return !!ability?.spell && !!ability.effects.length && ability.effects.every(e => e.kind === 'apply'
      && /enem/.test(e.target) && !!Repertoire.given.statuses()[e.status] && Conditions.skips(e.status));
  }
}
