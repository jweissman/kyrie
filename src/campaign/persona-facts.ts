import { ModuleWriter, type Change, type World } from 'kyr-lang';
import type { Creature } from '../creature';
import { Persona } from '../ports/persona';
import { ActorValues } from '../rules/actor-values';
import { PersonWords } from '../ports/person-words';
import type { CompanyWords } from '../rules/trait-perks';

// What the world holds of who each of the company is (core.kyr's persona): each of their twenty-six graded words, as
// drawn for them (see Persona), but for those that something else of theirs says already. Six are what an ability score
// is (Persona.faculty), and are the score's: the draw is made apart from it, and a warrior told as mighty had been held
// as brawn 1, his praise made no easier by the presence his page tells of (OR-13532). Two are the company's: wealth is
// its coin (PersonWords' thresholds, the same a townsperson's wealth is said by: below 8 impoverished, from 2000
// decadent), so the word rises and falls with the purse; and sway is its station, where the world holds one (a commoner
// marginal, an aristocrat or a prince influential), else as drawn. The company alone for now: the world's people keep
// their chancery grades (bonds.kyr's grade) until they are made by the person template too (OR-7421).
export class PersonaFacts {
  static readonly sway: Record<string, number> = { commoner: 2, aristocrat: 4, prince: 5 };
  static of(world: World, company: string, members: Creature[], references: Map<string, string>): Change[] {
    if (!world.measures('persona')) { return []; }
    const theirs = this.company(world, company, members);
    return members.flatMap(c => {
      const reference = references.get(c.id);
      if (!c.persona || !reference) { return []; }
      const values = { ...Persona.unpack(c.persona), ...this.scored(c), ...theirs };
      return Object.entries(values).map(([word, value]) => ({ kind: 'set' as const,
        call: ModuleWriter.call('persona', reference, `persona_${word}`), value: ModuleWriter.number(value) }));
    });
  }
  static scored(c: Creature): Record<string, number> {
    return Object.fromEntries(Object.entries(Persona.faculty).map(([quality, word]) =>
      [word, ActorValues.graded(c.base[quality as keyof typeof Persona.faculty])]));
  }
  // The two of every member's words that the company gives them, over what was drawn: its wealth, and its sway where
  // the world holds a station for it.
  static company(world: World, company: string, members: readonly Creature[]): CompanyWords {
    const sway = this.sway[this.station(world, company) ?? ''];
    return { wealth: this.wealth(members.reduce((sum, c) => sum + c.state.gold, 0)), ...sway ? { sway } : {} };
  }
  static wealth(coin: number): number { return 1 + PersonWords.wealthFrom.filter(n => coin >= n).length; }
  private static station(world: World, company: string): string | undefined {
    if (!world.relates('stationOf')) { return undefined; }
    return /station_(\w+)$/.exec(world.one('stationOf', company) ?? '')?.[1];
  }
}
