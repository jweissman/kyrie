import { afterEach, describe, expect, it } from 'bun:test';
import { join } from 'node:path';
import { Deem } from 'deem';
import { GenerationFormulas } from '../../scripts/generation-formulas';
import { KeptFormulas } from '../../src/rules/kept-formulas';

// The generation setting's formulas read ahead (OR-7850): what is kept is what Deem's grammar reads, and Deem runs what
// it is given without its grammar.
const root = join(import.meta.dir, '../..'), store = Deem as unknown as {
  compiled: Map<string, { tree: unknown }>; parse(text: string): unknown };
describe('the generation setting\'s formulas, read ahead', () => {
  const parse = store.parse;
  afterEach(() => { store.parse = parse; });
  it('are the grammar\'s own trees, of nearly every formula written', async () => {
    const kept = (await import('../../data/generation/formulas.generated.json')).default as Record<string, unknown>;
    Deem.clearCache();
    const texts = GenerationFormulas.texts(root);
    expect(kept).toEqual(GenerationFormulas.trees(root));
    expect(Object.keys(kept).length).toBeGreaterThan(texts.length * 0.95);
  });
  it('are run as given, the grammar never asked, and give what the grammar\'s own gives', () => {
    const cases: [string, Record<string, number>][] = [['#a + #b * 2', { a: 3, b: 4 }],
      ['{x: #a, y: [1, #b]}', { a: 5, b: 6 }], ['concat(\'n\', #a > 2 ? \'more\' : \'less\')', { a: 3 }]];
    const read = cases.map(([text, given]) => Deem.evaluate(text, given));
    const trees = Object.fromEntries(cases.map(([text]) => [text, structuredClone(KeptFormulas.read(text)!)]));
    Deem.clearCache();
    KeptFormulas.give(trees);
    store.parse = () => { throw new Error('the grammar was asked'); };
    expect(cases.map(([text, given]) => Deem.evaluate(text, given))).toEqual(read);
  });
});
