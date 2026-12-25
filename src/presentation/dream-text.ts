import { Abilities } from '../ports/abilities';
import type { ArenaAbility, Effect } from 'kyr-lang';

// The words of the rules the dream family brought (doc/design/oneiromancy-2026-12-25.md), apart from MechanicsText
// for its length: a cantrip with uses of its own, uses that only a night slept gives back, and a wish's draw among
// spells.
export class DreamText {
  // A cantrip's cost: cast at will, unless it has uses of its own (Whim).
  static cantrip(ability: ArenaAbility): string {
    const tradition = ability.spell!.tradition;
    return `${/^[aeiou]/.test(tradition) ? 'An' : 'A'} ${tradition} cantrip${ability.uses ? '' : ', cast at will'}.`;
  }
  // An ability's uses by the day, or by the night where only a night slept gives them back (Ability.recharges).
  static span(ability: ArenaAbility): string {
    return Abilities.of(ability.id)?.recharges === 'night' ? 'a night: a night\'s sleep gives it back, and no shorter rest'
      : 'a day, until a night\'s rest';
  }
  // The end of "one of these": a draw among spells, each cast at no cost, by their names; else the effects as told.
  static drawn(effects: Effect[], told: () => string): string {
    const spells = effects.flatMap(e => e.kind === 'cast' ? [Abilities.of(e.ability)?.name ?? e.ability] : []);
    return spells.length === effects.length && spells.length
      ? ` spells, drawn at random and cast at no cost: ${spells.join(' / ')}` : `, drawn at random: ${told()}`;
  }
}
