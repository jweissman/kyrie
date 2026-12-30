import type { ArenaAbility } from 'kyr-lang';
import { Effects } from './effects';
import type { BattleState, Command, Fighter } from './model';
import type { Reckoned } from './reckoned';
import type { Leaning } from './rules/catalog-schema';

// What the conditions a fighter holds incline it to (Condition.leans), added to what the tactics make of each act: a
// general form, which knows no condition by name. An act is of a kind by what its effects do, so that a warrior's cut
// and a mage's dart are both harm; and what it is weighed by is read of the one it is aimed at, as the fight stands.
// One who holds no such condition is asked nothing more than whether it does, once a choice. No content of the game
// says any (test/leanings).
export class Leanings {
  private static readonly harms: ReadonlySet<string> = new Set(['attack', 'damage', 'drain']);
  private static readonly foes: ReadonlySet<string> = new Set(['enemy', 'enemies', 'random enemy', 'random enemies']);
  // shield: standing in front of another, never of oneself.
  private static does(ability: ArenaAbility, to: Leaning['to'], alone: boolean): boolean {
    return ability.effects.some(e => {
      switch (to) {
        case 'harm': return Leanings.harms.has(e.kind);
        case 'mend': return e.kind === 'heal';
        case 'shield': return e.kind === 'apply' && !alone && !!Effects.status(e.status).guard;
        case 'brace': return e.kind === 'apply' && e.target === 'self' && !!Effects.status(e.status).braces;
        case 'hinder': return e.kind === 'apply' && Leanings.foes.has(e.target);
      }
    });
  }
  private static mends(known: Reckoned, f: Fighter): boolean {
    return f.abilities.some(id => known.ability(id)?.effects.some(e => e.kind === 'heal'
      && (e.target === 'ally' || e.target === 'allies')));
  }
  // What a leaning's condition may ask, beside the actor's own values (#level): the life left to the actor and to the
  // one aimed at, in hundredths; whether that one is pressed (a foe still standing has struck it last, or means to
  // strike it) or can mend others; and its share, in hundredths, of the harm its side has done.
  private static facts(state: BattleState, known: Reckoned, target: Fighter): Record<string, number> {
    const { actor } = known, { combatants } = state;
    const done = combatants.reduce((n, f) => n + (f.team === target.team ? f.harm ?? 0 : 0), 0);
    const pressed = combatants.some(f => f.hp > 0 && f.team !== target.team
      && (f.id === target.struck || state.intents?.[f.id]?.target === target.id));
    return { life: 100 * actor.hp / actor.maxHp, theirLife: 100 * target.hp / target.maxHp,
      theyArePressed: Number(pressed), theyMend: Number(this.mends(known, target)),
      theirShareOfHarm: done ? 100 * (target.harm ?? 0) / done : 0 };
  }
  static of(actor: Fighter): readonly Leaning[] {
    return actor.statuses.flatMap(s => Effects.status(s.id).leans ?? []);
  }
  static weigh(leans: readonly Leaning[], state: BattleState, command: Command, known: Reckoned): number {
    const ability = known.ability(command.ability), target = state.combatants.find(f => f.id === command.target);
    if (!ability || !target) { return 0; }
    const alone = target.id === known.actor.id;
    let facts: Record<string, number> | undefined;
    return leans.reduce((n, l) => n + (this.does(ability, l.to, alone)
      && (!l.under || target.statuses.some(s => s.id === l.under))
      && (!l.when || known.holds(l.when, facts ??= this.facts(state, known, target))) ? l.by : 0), 0);
  }
}
