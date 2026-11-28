import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { FantasyVerbs } from '../../src/canon/fantasy-verbs';
import { parseAbility } from 'kyr-lang';

// The effect language's verbs declared by the rules, not the grammar (OR-1332): each sentence reads as the effect it
// read as when its verb was a grammar alternative, by the change its declaration lowers to; with no vocabulary it is
// no sentence at all, so that no hard-coded alternative is left behind.
const grammar = readFileSync('packages/kyr-lang/src/Abilities.ohm', 'utf8');
const declared: [string, string, object][] = [
  ['Try', 'Try opening on it.', { kind: 'try', verb: 'opening', target: 'it' }],
  ['Deal', 'Deal (3d6 + statMod(#wisdom)) radiant damage to enemies.', { kind: 'damage',
    amount: { kind: 'deem', expression: '3d6 + statMod(#wisdom)' }, damageType: 'radiant', target: 'enemies' }],
  ['Kill', 'Kill enemy.', { kind: 'kill', target: 'enemy' }],
  ['Heal', 'Heal (1d8 + cappedLevel(5)) health to ally.',
    { kind: 'heal', amount: { kind: 'deem', expression: '1d8 + cappedLevel(5)' }, target: 'ally' }],
  ['Grant', 'Grant 8 gold to self.',
    { kind: 'gain', amount: { kind: 'literal', value: 8 }, resource: 'gold', target: 'self' }],
];

describe('the ability verbs the rules declare', () => {
  for (const [verb, sentence, effect] of declared) {
    it(`reads ${verb} by its declaration, and the grammar has no word for it`, () => {
      expect(grammar).not.toContain(`"${verb}"`);
      expect(parseAbility('x', 'X', sentence, FantasyVerbs.resolve).effects).toEqual([expect.objectContaining(effect)]);
      expect(() => parseAbility('x', 'X', sentence)).toThrow('No vocabulary for');
    });
  }
  it('keeps what a fight alone keeps out of the world: its verbs carry no change for the world to read', () => {
    expect(FantasyVerbs.resolve('Kill random enemy')).toEqual({ kind: 'kill', target: 'random enemy' });
    expect(FantasyVerbs.resolve('Heal 4 health to allies')).toEqual(
      { kind: 'heal', amount: { kind: 'literal', value: 4 }, target: 'allies' });
    expect(() => FantasyVerbs.resolve('Grant 3 nonexistent_resource to self')).toThrow('No declared verb matches');
  });
  it('reads a save, a condition and an outcome around a declared verb as it did around the alternative', () => {
    expect(parseAbility('x', 'X', 'If (#level > 2), Heal 2 health to self unless wisdom save against (12).',
      FantasyVerbs.resolve).effects).toEqual([{ kind: 'heal', amount: { kind: 'literal', value: 2 }, target: 'self',
      when: '#level > 2', save: { stat: 'wisdom', difficulty: { kind: 'deem', expression: '12' } } }]);
  });
});
