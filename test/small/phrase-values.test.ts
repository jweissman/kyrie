import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyPhrases, ModuleParser } from 'kyr-lang';

// Mercy's phrases give an act's changes as values (OR-8392): each phrase's body read once with a mark for each hole,
// each mark then replaced by what fills it. For every phrase of the library, filled two ways, the changes are the very
// ones its statements written out and parsed make, as the lowering wrote and the parser read them before.
const library = MercyPhrases.library(readFileSync(join(import.meta.dir, '../../data/rules/scene.mercy'), 'utf8'),
  'scene.mercy');
const fills = [
  { integer: '3', string: '"a word"', name: 'moll' },
  { integer: '12', string: '"two words, and more"', name: 'party' },
];
const parsed = (statements: string[]) => ModuleParser.parse(`Module t "t" {\n  Action a "a" {\n`
  + `    On success { ${statements.join(' ')} }\n  }\n}`).actions[0]!.success;
describe('a phrase\'s changes, as values', () => {
  it('are, for every phrase filled, the changes its statements written out make', () => {
    const acts = library.phrases().filter(p => p.body.trim());
    expect(acts.length).toBeGreaterThan(20);
    for (const fill of fills) {
      for (const p of acts) {
        const values = Object.fromEntries(p.holes.map((h, i) => [h.name, h.type === 'integer' ? fill.integer
          : h.type === 'string' ? fill.string : `${fill.name}${i}`]));
        const written = MercyPhrases.fill(p, values).statements;
        expect([p.name, MercyPhrases.changes(p, values)]).toEqual([p.name, parsed(written)]);
      }
    }
  });
  it('are none where a hole is filled by what a mark cannot stand for', () => {
    const gold = library.phrases().find(p => p.name === 'gold')!;
    expect(MercyPhrases.changes(gold, { who: 'party', n: 'twelve' })).toBeUndefined();
    expect(MercyPhrases.changes(gold, { who: 'party', n: '12' })).toEqual(parsed(['Increase quantity(party, gold) by 12.']));
  });
});
