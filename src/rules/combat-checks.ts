import type { ArenaAbility } from 'kyr-lang';
import type { EffectContext } from '../effect-context';
import type { Attribute } from '../creature';
import type { Fighter } from '../model';
import { Conditions } from '../ports/conditions';
import { Checks, type Check } from './checks';
import { Effecting } from './effecting';
import { Fighting } from './fighting';

// The acting fighter makes the check, even when another companion would be better at it.
export class CombatChecks {
  static bonus(actor: Fighter, skill: string, stat: Attribute = Checks.qualities[skill]!) {
    if (!stat) { throw new Error(`No ability for combat skill ${skill}`); }
    const modifier = Fighting.statMod(Effecting.given.scores(actor)[stat]);
    const known = actor.skills?.includes(skill) || actor.equipment?.skills?.includes(skill)
      || actor.statuses.some(s => Conditions.of(s.id)?.grants?.includes(skill));
    const trained = known ? Checks.proficiency(actor.level) : 0;
    const racial = Checks.racial(actor, skill);
    return { stat, modifier, trained, ...racial ? { racial } : {} };
  }
  static made(actor: Fighter, skill: string,
    at: { difficulty: number; die: number; turn: number; stat?: Attribute }): Check {
    const { turn, difficulty, die } = at, bonus = this.bonus(actor, skill, at.stat);
    const rolled = die + bonus.modifier + bonus.trained + (bonus.racial ?? 0);
    const proof = Checks.automatic(actor, skill);
    return { type: 'check', actor: actor.id, turn, skill, difficulty, die, rolled, ...bonus,
      success: proof || rolled >= difficulty, ...proof ? { unrolled: true, proof } : {} };
  }
  // Check once per casting after its cost is paid, before any effect, including placement of a persistent area.
  static casting(actor: Fighter, ability: ArenaAbility, context: EffectContext): Check | undefined {
    if (!ability.spell || context.free || context.source?.kind === 'item') { return; }
    const base = actor.statuses.reduce((dc, s) => {
      const ward = Conditions.of(s.id)?.castingDC;
      return Math.max(dc, (ward === 'amount' ? s.amount : ward) ?? 0);
    }, 0);
    if (!base) { return; }
    const key = `casting:${actor.id}:${ability.id}:${context.turn}`;
    const die = Fighting.d20(() => context.expressions!.numberAt(key, '1d20'), Effecting.given.modifiers(actor));
    return this.made(actor, 'concentration', { turn: context.turn, die, difficulty: base + ability.spell.level });
  }
  // The same adjusted d20 as Fighting.d20, including one possible reroll of a natural one.
  static odds(actor: Fighter, skill: string, difficulty: number, stat?: Attribute): number {
    if (Checks.automatic(actor, skill)) { return 1; }
    const b = this.bonus(actor, skill, stat), m = Effecting.given.modifiers(actor);
    const need = difficulty - b.modifier - b.trained - (b.racial ?? 0);
    if (need <= 1) { return 1; }
    const face = Math.ceil(need - (m.allRolls ?? 0));
    const chance = Math.min(1, Math.max(0, (21 - face) / 20));
    return m.rerollNaturalOnes && face > 1 ? chance * 21 / 20 : chance;
  }
}
