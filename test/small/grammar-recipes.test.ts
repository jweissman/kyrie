import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { GrammarRecipes } from '../../scripts/grammar-recipes';
import { Grammars, ModuleParser, parseAbility } from 'kyr-lang';

// The Kyr grammars the parser loads are its sources' (see Grammars): each recipe kept is the one its .ohm source makes
// now, so a grammar edited and not made again fails here, not at play (run `bun scripts/grammar-recipes.ts`); and Kyr
// is read by the recipe as it was by the source. They stand base first (the three Kyrs, OR-2156): KyrCore, KyrEffect
// on it, Kyr (World) on KyrEffect, KyrQuick on Kyr; a lower grammar has none of the rules of one above it, and each
// starts from its own whole text.
describe('the grammars loaded from their recipes', () => {
  it('are the recipes their sources make now', () => {
    for (const [file, recipe] of Object.entries(GrammarRecipes.built())) {
      expect([file, readFileSync(`packages/kyr-lang/src/${file}`, 'utf8').trim() === recipe]).toEqual([file, true]);
    }
  });
  it('read Kyr as the sources did', () => {
    const m = ModuleParser.parse('Module m "M" { Place yard "the yard" is room at 0, 0 outdoors. Goal false. }');
    expect(m.entities.map(e => e.id)).toContain('yard');
  });
  it('stand base first, each on the one below and knowing none above', () => {
    const chain: string[] = [];
    for (let g: typeof Grammars.quick | undefined = Grammars.quick; g?.name !== 'BuiltInRules'; g = g?.superGrammar) {
      chain.push(g!.name);
    }
    expect(chain).toEqual(['KyrQuick', 'Kyr', 'KyrEffect', 'KyrCore']);
    expect([Grammars.kyr.superGrammar.name, Grammars.effect.superGrammar.name, Grammars.core.name])
      .toEqual(['KyrEffect', 'KyrCore', 'KyrCore']);
    const has = (g: typeof Grammars.kyr, rule: string) => rule in g.rules;
    expect([has(Grammars.core, 'ident'), has(Grammars.core, 'Program'), has(Grammars.effect, 'Program'),
      has(Grammars.effect, 'Module'), has(Grammars.effect, 'Predicate'), has(Grammars.kyr, 'Program')])
      .toEqual([true, false, true, false, false, true]);
    expect([Grammars.effect.match('Flee.').succeeded(), Grammars.kyr.match('Module m "M" { }').succeeded()])
      .toEqual([true, true]);
  });
  it('read an effect sentence by Effect alone, its amount a Deem slot of the base', () => {
    const applied = parseAbility('a', 'A', 'Apply poison to enemy for 3 turns unless constitution save against (10 + 2).');
    expect(applied.effects).toEqual([{ kind: 'apply', status: 'poison', target: 'enemy', duration: 3,
      save: { stat: 'constitution', difficulty: { kind: 'deem', expression: '10 + 2' } } }]);
  });
});
