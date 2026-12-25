import { describe, expect, it } from 'bun:test';
import { RatchetCensus } from '../../scripts/ratchet-census';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The ratchet census reads the ratchets as they stand (OR-8479, the owner's "ratchet zero" party of 13 December:
// every ratchet listed with its value and its gap to zero). It finds the ratchets a spec holds as a constant by the
// pattern each number stands in, and a spec rewritten leaves its pattern behind: the page's reads of words and of id
// spellings, at none since 21 December and held since as an equality with nothing, were then reported as "its
// pattern is gone", two ratchets that had reached zero. Held here: every pattern still finds its ratchet, and every
// ratchet of the ledger is counted.
describe('the ratchet census', () => {
  it('finds every ratchet a spec holds as a constant, none with its pattern gone', () => {
    const held = RatchetCensus.constants();
    expect(held.filter(c => c.value === undefined).map(c => `${c.file}: ${c.what}`)).toEqual([]);
    expect(held.filter(c => !Number.isInteger(c.value) || c.value! < 0)).toEqual([]);
  });
  it('reads a ratchet held as an equality with nothing as zero', () => {
    const reads = RatchetCensus.constants().filter(c => c.file === 'test/small/text-inference-ratchet.test.ts');
    expect(reads.map(c => [c.what, c.value])).toEqual([['the page\'s reads of words', 0],
      ['the page\'s reads of id spellings', 0]]);
  });
  it('counts every ratchet of the ledger once, in its family, a falling one at zero or still open', () => {
    const ledger = Ratchets.read('ratchets.json'), families = RatchetCensus.families(ledger);
    expect(families.reduce((n, f) => n + f.entries, 0)).toBe(Object.keys(ledger).length);
    expect(families.filter(f => f.falling + f.rising !== f.entries || f.open > f.falling).map(f => f.name)).toEqual([]);
    expect(RatchetCensus.report([]).join('\n')).not.toContain('its pattern is gone');
  });
});
