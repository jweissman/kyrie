import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { FantasyVerbs } from '../../src/canon/fantasy-verbs';
import { parseAbility } from '../../src/lang';

// The effect language's verbs declared by the rules, not the grammar (OR-1332): each sentence reads as the effect it
// read as when its verb was a grammar alternative, by the change its declaration lowers to; with no vocabulary it is
// no sentence at all, so that no hard-coded alternative is left behind.
const grammar = readFileSync('src/lang/Abilities.ohm', 'utf8');
const declared: [string, string, object][] = [
  ['Try', 'Try opening on it.', { kind: 'try', verb: 'opening', target: 'it' }],
  ['Kill', 'Kill enemy.', { kind: 'kill', target: 'enemy' }],
];

describe('the ability verbs the rules declare', () => {
  for (const [verb, sentence, effect] of declared) {
    it(`reads ${verb} by its declaration, and the grammar has no word for it`, () => {
      expect(grammar).not.toContain(`"${verb}"`);
      expect(parseAbility('x', 'X', sentence, FantasyVerbs.resolve).effects).toEqual([expect.objectContaining(effect)]);
      expect(() => parseAbility('x', 'X', sentence)).toThrow('No vocabulary for');
    });
  }
  it('keeps what a fight alone keeps out of the world: Kill carries no change for the world to read', () => {
    expect(FantasyVerbs.resolve('Kill random enemy')).toEqual({ kind: 'kill', target: 'random enemy' });
  });
});
