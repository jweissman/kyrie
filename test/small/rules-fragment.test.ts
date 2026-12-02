import { describe, expect, it } from 'bun:test';
import { Cycles } from '../../scripts/cycles';
import { HitDicePool } from '../../src/rules/hit-dice-pool';
import { CharacterFacts, type CharacterFactsDomain } from '../../src/rules/character-facts';
import { Effecting, type EffectEngine } from '../../src/rules/effecting';
import type { Port } from '../../src/rules/port';
import type { Fighter } from '../../src/model';

// OR-7212's bar (the maturity review of 2 December): a rule runs as a fragment, its ports filled by a tiny fixture,
// with no campaign, no canon and no resolver. The SRD's Sleep (a pool of 4 Hit Dice) falls on the fewest Hit Dice
// first, and passes by whoever is proof against its save; the fixture says what each creature's Hit Dice are and who
// is proof, and the rule decides the rest.
class Fixture {
  // The rule's own file and everything it imports by value: the rules, their ports, and nothing above them.
  static reach(file: string): string[] {
    const imports = Cycles.imports(), seen = new Set<string>(), todo = [file];
    while (todo.length) {
      const at = todo.pop()!;
      if (seen.has(at)) { continue; }
      seen.add(at);
      todo.push(...imports.filter(e => e.startsWith(`${at} -> `)).map(e => `${e.split(' -> ')[1]!}.ts`));
    }
    return [...seen].sort();
  }
  static fighter(id: string, level: number): Fighter { return { id, level, raceId: id } as unknown as Fighter; }
  // The fixture's ports, each standing in while the rule runs and giving back what was there.
  static with<T>(ports: [Port<never>, unknown][], run: () => T): T {
    const kept = ports.map(([port]) => port.provided());
    ports.forEach(([port, value]) => { port.provide(value as never); });
    try { return run(); } finally { ports.forEach(([port], i) => { port.provide(kept[i] as never); }); }
  }
}

describe('a rule as a fragment', () => {
  it('imports nothing above the rules and their ports', () => {
    expect(Fixture.reach('src/rules/hit-dice-pool.ts').filter(f => !/^src\/(rules|ports)\//.test(f))).toEqual([]);
  });
  it('resolves an effect on ports a tiny fixture fills, with no campaign', () => {
    const facts = { hitDice: (a: { level: number }) => a.level } as unknown as CharacterFactsDomain;
    const engine = { immune: (f: Fighter, kind: string) => f.id === 'ghoul' && kind === 'sleep' } as unknown as
      EffectEngine;
    const fighters = [Fixture.fighter('ogre', 4), Fixture.fighter('ghoul', 2), Fixture.fighter('kobold', 1),
      Fixture.fighter('goblin', 1), Fixture.fighter('orc', 2)];
    const held = Fixture.with([[CharacterFacts as Port<never>, facts], [Effecting as Port<never>, engine]],
      () => HitDicePool.held({ hitDice: 4, save: { kind: 'sleep' } } as never, fighters));
    // The kobold and the goblin (1 each), then an orc (2): 4 dice spent; the ogre's 4 are past the pool; the ghoul is
    // proof, held to save and saving, and takes nothing from it.
    expect(held.map(f => f.id)).toEqual(['ghoul', 'kobold', 'goblin', 'orc']);
  });
});
