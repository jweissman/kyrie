import type { Battle } from './battle';
import type { BattleState } from './model';

// What each in a fight is called, with those called alike always told apart: "the banshee I", "the banshee II", on
// their cards, in the order, in the rows that aim at them and in the telling, for every client (the design of
// 8 December, its Decided §4, doc/design/proposal-2026-12-08-combat.md: three cards had read "The banshee" and the
// telling "The banshee and the banshee fan out round Dunstan", and a player could not plan to fell one before it
// acted). It overrides the 4 December ruling that numbered them only while a target was chosen. Each keeps its number
// for the whole fight, by its stable place in it (Battle.roster): the fallen and the fled keep theirs, and one that
// joins takes the next.
export class FightNames {
  // called: what the company calls each in the fight (BandNames), where a client knows it.
  static of(battle: Battle, called?: ReadonlyMap<string, string>): Map<string, string> {
    const state = battle.view, at = new Map(battle.roster.map((id, n) => [id, n]));
    const all = [...state.combatants, ...state.departed ?? []]
      .map((f, n) => ({ id: f.id, name: called?.get(f.id) ?? f.name, n: at.get(f.id) ?? at.size + n }))
      .sort((a, b) => a.n - b.n);
    return FightNames.apart(all);
  }
  // The fight as it stands, each called as told apart (the terminal's table, its telling and its targets).
  static state(battle: Battle, called?: ReadonlyMap<string, string>): BattleState {
    const names = FightNames.of(battle, called), state = battle.state;
    return { ...state, combatants: state.combatants.map(f => ({ ...f, name: names.get(f.id) ?? f.name })),
      ...state.departed ? { departed: state.departed.map(f => ({ ...f, name: names.get(f.id) ?? f.name })) } : {} };
  }
  // Those called alike numbered in the order given; one called as no other is, as called.
  static apart(named: readonly { id: string; name: string }[]): Map<string, string> {
    const alike = new Map<string, string[]>();
    for (const f of named) { alike.set(f.name.toLowerCase(), [...alike.get(f.name.toLowerCase()) ?? [], f.id]); }
    return new Map(named.map(f => {
      const ids = alike.get(f.name.toLowerCase())!;
      return [f.id, ids.length > 1 ? `${f.name} ${FightNames.numeral(ids.indexOf(f.id) + 1)}` : f.name];
    }));
  }
  // A number as Roman numerals, as a king or a ship is told apart: 1 I, 4 IV, 12 XII.
  static numeral(n: number): string {
    const marks: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
      [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let out = '', left = n;
    for (const [value, mark] of marks) { while (left >= value) { out += mark; left -= value; } }
    return out;
  }
}
