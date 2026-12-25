import type { Area, ArenaAbility, Effect } from 'kyr-lang';
import { Positions } from '../rules/positions';

// The targets and saves of an ability belong to the whole sequence of effects.
export class EffectSummary {
  // Whom an area catches where it is aimed (see Positions).
  static readonly areas: Record<Area, string> = {
    burst: 'everyone but you where it bursts, friend or foe',
    cone: 'everyone between you and where it is aimed, friend or foe',
    line: 'the one it is aimed at, and the first in each place its line crosses before and beyond, friend or foe',
  };
  // A single roll per target can protect against several effects. Say the outcome once, beside the whole spell.
  static shared(ability: ArenaAbility): string | undefined {
    const { effects, resist } = ability;
    if (!resist || effects.length < 2 || effects[0]!.onResist !== 'half') { return; }
    const rest = effects.slice(1), save = resist.kind.charAt(0).toUpperCase() + resist.kind.slice(1);
    if (rest.every(e => e.onResist === 'half')) {
      return 'one ' + save + (rest.length === 1 ? ' save halves both amounts' : ' save halves each amount');
    }
    if (rest.every(e => e.onResist === 'negate')) {
      return 'one ' + save + ' save halves the damage and prevents the other effects';
    }
    return;
  }
  static of(ability: ArenaAbility, render: (effect: Effect, target: boolean | string) => string): string {
    // Enemies drawn at random are drawn once: a later effect falls on the same ones; one enemy or ally, named once, is
    // "it" after.
    const area = Positions.area(ability), shared = this.shared(ability);
    const parts = ability.effects.map((e, i) => {
      const before = ability.effects.slice(0, i).some(p => p.target === e.target);
      const target = area && Positions.spread(e) ? before ? 'each caught' : this.areas[area]
        : e.target === 'random enemies' ? before
          : before && e.target === 'enemy' ? 'it' : before && e.target === 'ally' ? 'that ally' : false;
      return render(shared ? { ...e, onResist: undefined } : e, target);
    });
    if (!shared) { return parts.join('; '); }
    return parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1)! + ' (' + shared + ')';
  }
}
