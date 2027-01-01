import type { Battle } from '../battle';
import { Content } from '../content';
import type { Command, Fighter } from '../model';
import { Peril } from '../peril';
import { Odds } from '../presentation/odds';
import { Expressions } from '../rules/expressions';
import { Tactics } from '../tactics';
import type { Asked, Row } from './dive-told';

interface Tried { command: Command; falls: number }
// of: who could fall; acts: what each answer does.
interface Stop { of: string; asked: Asked; acts: readonly Command[] }
// Where a fight of the dive stops (DR-684): on a turn of one of the four, where one of them could fall before the next
// (Peril) and what is done now would change it by a tenth at the least. Each act is tried from that moment, over the
// same few dice, until whoever is in danger has had the round out.
export class DivePeril {
  private static readonly dice = 12;
  private static readonly acts = 4;
  private static readonly apart = 0.1;
  // No fight is left, and nothing said to end one, from here.
  private static readonly never = new Set(['flee', 'parley', 'yield', 'wait']);
  // again: the same fight as it stands now, made anew, to be tried in.
  static asked(battle: Battle, again: () => Battle): Stop | undefined {
    const who = this.threatened(battle);
    if (!who) { return undefined; }
    const tried = this.offered(battle).map(command => ({ command, falls: this.falls(again, command, who.id) }))
      .sort((a, b) => a.falls - b.falls);
    const kept = tried.reduce((some: Tried[], t) => some.length < 3
      && (!some.length || t.falls - some.at(-1)!.falls >= this.apart) ? [...some, t] : some, []);
    if (kept.length < 2 || kept[0]!.falls > 0.9) { return undefined; }
    const actor = battle.view.combatants.find(f => f.id === battle.view.actor)!;
    return { of: who.id, acts: kept.map(t => t.command), asked: { of: 'danger', title: `${who.name} could fall.`,
      says: [`${who.name} has ${who.hp} of ${who.maxHp}. It is ${actor.name}'s turn.`],
      rows: kept.map((t, i) => this.row(battle, t, [who, i])) } };
  }
  private static row(battle: Battle, { command, falls }: Tried, [who, n]: readonly [Fighter, number]): Row {
    const { combatants } = battle.view, by = combatants.find(f => f.id === command.actor)!;
    const at = combatants.find(f => f.id === command.target)!, self = at.id === by.id;
    const act = command.ability === 'melee' ? 'Strike' : Content.ability(command.ability)?.name ?? command.ability;
    return { id: String(n), label: `${act}${self || at.team !== by.team ? '' : `: ${at.name}`}`,
      aside: falls <= 0.07 ? `${who.name} almost never falls` : `${who.name} falls ${Odds.said(falls)}` };
  }
  private static threatened(battle: Battle): Fighter | undefined {
    const { combatants, actor } = battle.view;
    if (combatants.find(f => f.id === actor)?.team !== 'fighters') { return undefined; }
    return combatants.filter(f => f.team === 'fighters' && f.hp > 0)
      .map(f => ({ f: f as Fighter, chance: Peril.chance(battle, f, Peril.aimed(battle, f)) }))
      .filter(x => x.chance >= Peril.worth).sort((a, b) => b.chance - a.chance)[0]?.f;
  }
  // What can be done now, each act at whoever the tactics would have it done to, the likeliest first.
  private static offered(battle: Battle): Command[] {
    const { state } = battle, best = new Map<string, { command: Command; score: number }>();
    for (const command of battle.plain(battle.legalCommands()).filter(c => !this.never.has(c.ability))) {
      const score = Tactics.score(state, command);
      if (score > (best.get(command.ability)?.score ?? -Infinity)) { best.set(command.ability, { command, score }); }
    }
    const all = [...best.values()].sort((a, b) => b.score - a.score).map(b => b.command);
    return [...new Set([...all.slice(0, this.acts - 1), ...all.filter(c => c.ability === 'defend')])];
  }
  private static falls(again: () => Battle, command: Command, who: string): number {
    let fell = 0;
    for (let d = 0; d < this.dice; d++) {
      const battle = again();
      Reflect.set(battle, 'expressions', new Expressions(`dive:${d}`));
      battle.step(command);
      // The rest of the round, and the foes' turns of the next.
      for (let left = battle.view.combatants.filter(f => f.hp > 0).length; left > 0 && !battle.view.outcome; left--) {
        battle.step(battle.chosen());
      }
      fell += Number((battle.view.combatants.find(f => f.id === who)?.hp ?? 0) <= 0);
      battle.close();
    }
    return fell / this.dice;
  }
}
