import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { CorpusLedger } from '../../scripts/corpus-ledger';

// The corpus ledger (OR-9585): a row a scenario, generated (bun scripts/corpus-ledger.ts --write), never hand-kept.
describe('the corpus ledger', () => {
  it('holds a row for every adventure, going-on and opening', () => {
    const text = readFileSync(CorpusLedger.out, 'utf8');
    const rows = new Set([...text.matchAll(/^\| ((?:goings-on\/|openings\/)?[\w-]+)[ |]/gm)].map(m => m[1]!));
    const missing = CorpusLedger.folders().map(({ area, id }) => area === 'adventures' ? id : `${area}/${id}`)
      .filter(id => !rows.has(id));
    expect(missing).toEqual([]);
  });
  it('reads the provinces the world gate entered by name, seed by seed', () => {
    expect(CorpusLedger.entered('test/fixtures/corpus-words/quantity-readings.json'))
      .toEqual({ s0: ['lull', 'eelbell', 'tessary'], s4: ['strewnfield', 'weatherdrove'] });
  });
  it('names a scenario by its folder, its title and its province, not by a common word', () => {
    // A work of no folder (no spec here is bound to an adventure: test/small/adventure-bound).
    const names = CorpusLedger.names('adventures', 'mere-hollow', 'Mere Hollow', { name: 'Merewater' });
    const named = (text: string) => names.some(n => n.test(text));
    expect([named('data/adventures/mere-hollow/x.kyr'), named('in Mere Hollow'), named('at Merewater'),
      named('a mere hollow in the bank')]).toEqual([true, true, true, false]);
  });
});
