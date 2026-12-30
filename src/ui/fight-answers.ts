import type { ArenaAbility } from 'kyr-lang';
import { AbilityUse } from '../ability-use';
import { Content } from '../content';
import { HeavyBlow } from '../heavy-blow';
import type { BattleState, Fighter } from '../model';
import type { CombatScreen } from '../presentation/screen-types';
import { Reckoned } from '../reckoned';
import { Summoning } from '../summoning';

// What an act of the one whose turn it is does about a heavy blow gathered against the company (HeavyBlow, OR-3304),
// for its row in every client: a guard, which turns it (one aimed at a companion too, stood in front of); a blow or a
// hold, how likely it is to break each gathered (by who gathers it). Nothing, on a turn with nothing gathered.
export interface Answers { turns?: string; breaks?: Record<string, { blow: string; odds: number }> }
export class FightAnswers {
  static of(state: Readonly<BattleState>, actor: Readonly<Fighter>, ability: ArenaAbility): Answers {
    const gathered = HeavyBlow.gathering(state.combatants, actor.team);
    if (!gathered.length) { return {}; }
    const mine = gathered.filter(f => !Summoning.calls(Content.ability(f.windup!.ability)!))
      .find(f => f.windup!.target === actor.id || HeavyBlow.covers(ability));
    const known = new Reckoned(actor as Fighter);
    // One with another in front of it is reached by nothing aimed at it alone.
    const open = gathered.filter(f => !AbilityUse.guard(ability, actor as Fighter, f.id, state.combatants));
    const breaks = open.flatMap(f => {
      const odds = HeavyBlow.breaks(ability, known, f);
      return odds > 0 ? [[f.id, { blow: FightAnswers.blow(f), odds }] as const] : [];
    });
    return { ...mine && HeavyBlow.guards(ability)
      ? { turns: FightAnswers.blow(mine) } : {},
    ...breaks.length ? { breaks: Object.fromEntries(breaks) } : {} };
  }
  // What is gathered as it is said of whoever gathers it, after "its": "falling blow"; and a call as "call", whoever
  // it is for ("breaks its call the pack" had been said).
  static blow(f: Readonly<Fighter>): string {
    const id = f.windup!.ability, ability = Content.ability(id);
    return ability && Summoning.calls(ability) ? 'call' : (ability?.name ?? id).toLowerCase();
  }
  // The guard's stake in words: "turns its great swing aside".
  static said(a: Answers): { turns?: string } {
    return a.turns ? { turns: `turns its ${a.turns} aside` } : {};
  }
  // why: that one is put before another there is more to fear from (ActionChoice.why).
  static broken(a: Answers, target: string, why?: ReadonlyMap<string, number>):
    Pick<CombatScreen['abilities'][number]['targets'][number], 'breaks' | 'stops'> {
    const breaks = a.breaks?.[target], stops = why?.get(target);
    return { ...breaks ? { breaks } : {}, ...stops === undefined ? {} : { stops } };
  }
}
