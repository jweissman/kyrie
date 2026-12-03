import { ModuleWriter, type Change, type World } from 'kyr-lang';
import type { Creature } from '../creature';
import { Persona } from '../ports/persona';
import { PersonWords } from '../ports/person-words';

// What the world holds of who each of the company is (core.kyr's persona): each of their twenty-six graded words, as
// drawn for them (see Persona), but the two the world already says otherwise. Their wealth is the company's coin
// (PersonWords' thresholds, the same a townsperson's wealth is said by: below 8 impoverished, from 2000 decadent), so
// the word rises and falls with the purse; and their sway is the company's station, where the world holds one (a
// commoner marginal, an aristocrat or a prince influential), else as drawn. The company alone for now: the world's
// people keep their chancery grades (bonds.kyr's grade) until they are made by the person template too (OR-7421).
export class PersonaFacts {
  static readonly sway: Record<string, number> = { commoner: 2, aristocrat: 4, prince: 5 };
  static of(world: World, company: string, members: Creature[], references: Map<string, string>): Change[] {
    if (!world.measures('persona')) { return []; }
    const coin = members.reduce((sum, c) => sum + c.state.gold, 0);
    const station = this.station(world, company);
    return members.flatMap(c => {
      const reference = references.get(c.id);
      if (!c.persona || !reference) { return []; }
      const values = this.values(c.persona, coin, station);
      return Object.entries(values).map(([word, value]) => ({ kind: 'set' as const,
        call: ModuleWriter.call('persona', reference, `persona_${word}`), value: ModuleWriter.number(value) }));
    });
  }
  // A member's words as the world holds them: their own, with the company's wealth and sway.
  static values(packed: string, coin: number, station?: string): Record<string, number> {
    return { ...Persona.unpack(packed), wealth: this.wealth(coin),
      ...station && this.sway[station] ? { sway: this.sway[station] } : {} };
  }
  static wealth(coin: number): number { return 1 + PersonWords.wealthFrom.filter(n => coin >= n).length; }
  private static station(world: World, company: string): string | undefined {
    if (!world.relates('stationOf')) { return undefined; }
    return /station_(\w+)$/.exec(world.one('stationOf', company) ?? '')?.[1];
  }
}
