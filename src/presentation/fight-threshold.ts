import { SecondPerson } from 'kyr-lang';
import { CharacterFacts } from '../rules/character-facts';
import { Content } from '../content';
import { Counted } from '../counted';
import { HarmAhead, type Harm } from '../harm-ahead';
import { Peril } from '../peril';
import { Reckoned } from '../reckoned';
import type { BattleState, Fighter } from '../model';
import { FightStakes } from './fight-stakes';
import { Words } from './words';
import type { CombatScreen } from './screen-types';

// The threshold a fight opens on (OR-10899; the owner, 28 December, DR-378: "Engage vs Flee", with "a simple
// description of the belligerent party as well as a listing of your characters as they would be seen in combat"): from
// the fight's beginning until one of the company has acted in it, who stands against them in one sentence. A fight gone
// on into from another in the same command has been acted in, and has none.
export class FightThreshold {
  static of(c: Pick<CombatScreen, 'ours' | 'outcome' | 'foes' | 'allies' | 'exchanges' | 'danger'>, state?: BattleState):
    CombatScreen['threshold'] {
    if (!c.ours || c.outcome || this.acted(c)) { return undefined; }
    const against = this.against(c.foes.filter(f => f.hp > 0 && !f.down).map(f => f.name));
    // Of a fight that is no match for them there is nothing to weigh.
    const weight = state && c.danger !== 'slight' && this.weight(state);
    return { against, ...weight ? { weight } : {} };
  }
  // What is to be weighed before the fight is engaged (OR-13043; impatient-presser-v3-9, P86: beside "you could fall",
  // only "22/22" and "4 to 9", and "That could bring you down" said once it was too late): the health of what stands
  // there, what its next blows cost where they land, and whom of the company one turn of them could bring down (at the
  // chance a fight's words are said at: Peril.worth). unseen: the same of foes in the dark, whose health nobody can
  // see.
  static weight(state: BattleState): { said: string; unseen: string } | undefined {
    const up = state.combatants.filter(f => f.hp > 0), foes = up.filter(f => f.team !== 'fighters');
    const ours = up.filter(f => f.team === 'fighters'), harms: Harm[] = [], falls = new Set<Fighter>();
    for (const foe of foes) {
      const ability = Content.ability(state.intents?.[foe.id]?.ability ?? foe.windup?.ability ?? '');
      for (const one of ability ? ours : []) {
        const harm = HarmAhead.of(ability!, new Reckoned(foe), one);
        if (harm && harm[1] > 0) { harms.push(harm); }
        if (harm && Peril.fells(foe, ability!, one)) { falls.add(one); }
      }
    }
    if (!harms.length) { return undefined; }
    const many = foes.length > 1, who = many ? 'They' : this.one(foes[0]!);
    const hits = `${many ? 'hit' : 'hits'} for ${FightStakes.harm(harms.reduce(([least, most], h) =>
      [Math.min(least, h[0]), Math.max(most, h[1])]))}.`;
    const whom = ours.filter(f => falls.has(f)).map(f => SecondPerson.called(f.name, f.id === state.you));
    const fells = whom.length ? ` ${many ? 'One of them' : who} could bring ${Words.listed(whom, 'or')} down in one turn.` : '';
    const health = `${many ? 'have' : 'has'} ${foes.reduce((n, f) => n + f.hp, 0)} health${many ? ' among them' : ''}`;
    return { said: SecondPerson.worded(`${who} ${health} and ${hits}${fells}`), unseen: SecondPerson.worded(`${who} ${hits}${fells}`) };
  }
  // A person is spoken of by name, anything else as "it" (as the forecast has them: DangerSense).
  private static one(foe: Fighter): string {
    return CharacterFacts.given.ancestries()[foe.raceId] ? Words.upper(foe.name.split(', ')[0]!) : 'It';
  }
  // Whether one of the company has acted in the fight (FightPace offers it fought on from there).
  static acted(c: Pick<CombatScreen, 'allies' | 'exchanges'>): boolean {
    const ours = new Set(c.allies.map(a => a.id));
    return (c.exchanges ?? []).some(e => !!e.actor && ours.has(e.actor));
  }
  // "Three banshees stand against you.", "The hobgoblin chief and two hobgoblins stand against you."
  static against(names: readonly string[]): string {
    const count = new Map<string, number>();
    for (const n of names) { count.set(n, (count.get(n) ?? 0) + 1); }
    const said = [...count].map(([name, n]) => n > 1 ? Counted.many(n, name.replace(/^(the|a|an) /i, '')) : name);
    return `${Words.upper(Words.listed(said))} ${names.length > 1 ? 'stand' : 'stands'} against you.`;
  }
}
