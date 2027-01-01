import type { ArenaAbility } from 'kyr-lang';
import { Effects } from '../effects';
import type { BattleState, Command, Fighter } from '../model';

type Standing = Pick<BattleState, 'combatants'>;

// Whether an act would do nothing in the fight it is offered in, now (OR-14281: a cleric's first move by name against a
// badger was Comprehend Languages, and a mage's against a centipede was Light). It lays what is of use to the company
// elsewhere and to nobody here, for no fight reads what a condition grants (ConditionRule.grants); or it heals, and
// nobody of the company is hurt; or its harm can be aimed at none of those that are here (a cure's, at the undead).
// Such an act is never named on the hand, and stands with the rest of its kind.
export class FightIdle {
  static row(state: Standing, { ability, commands }: { ability: ArenaAbility; commands: readonly Command[] }):
    { idle?: true } {
    return this.is(state, ability, commands) ? { idle: true } : {};
  }
  static is(state: Standing, ability: ArenaAbility, commands: readonly Command[]): boolean {
    const own = state.combatants.find(f => f.id === commands[0]?.actor);
    return !!own && ability.effects.length > 0 && ability.effects.every(e => e.kind === 'apply'
      ? this.elsewhere(e.status) : e.kind === 'heal' ? !this.hurt(state, own) : e.target === 'enemy' && !this.faced(state, own, commands));
  }
  // A condition that grants something and is nothing else: no modifier, and no rule of its own.
  private static elsewhere(id: string): boolean {
    const status = Effects.status(id);
    return !!status.grants?.length && !Object.values(status.modifiers ?? {}).some(Boolean)
      && Object.keys(status).every(k => this.said.has(k));
  }
  private static readonly said: ReadonlySet<string> = new Set(['id', 'name', 'description', 'lifetime', 'modifiers',
    'grants', 'unheld', 'begins', 'ends', 'source']);
  private static hurt({ combatants }: Standing, own: Fighter): boolean {
    return combatants.some(f => f.team === own.team && f.hp < f.maxHp);
  }
  private static faced({ combatants }: Standing, own: Fighter, commands: readonly Command[]): boolean {
    const aimed = new Set(commands.map(c => c.target));
    return combatants.some(f => f.team !== own.team && aimed.has(f.id));
  }
}
