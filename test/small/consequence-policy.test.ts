import { describe, expect, it } from 'bun:test';
import type { ActConsequence } from '../../src/campaign/act-consequences';
import { ConsequencePolicy } from '../../src/campaign/consequence-policy';

// Every change an act commits is told, covered, merged, deferred or silent (the critical path review of 9 December):
// by the act's consequences where the engine tells it, by the kernel's table, or as an authored rule's own (a module's
// namespaced fact); a kernel relation of none is unclassified, for the census to count.
const lamp: ActConsequence = { kind: 'acquired', item: 'lamp', name: 'a lamp', by: 'wenna', owner: 'Wenna',
  handled: 'told' };
describe('every committed change classified (ConsequencePolicy)', () => {
  it('tells a thing the company took, and merges its place gone into it', () => {
    expect(ConsequencePolicy.classify('+ ownedItem(lamp, wenna)', [lamp], 'party')).toBe('told');
    expect(ConsequencePolicy.classify('- at(lamp, cellar)', [lamp], 'party')).toBe('merged');
    expect(ConsequencePolicy.classify('+ ownedItem(lamp, bran)', [], 'party')).toBe('silent');
  });
  it('covers the company come somewhere, defers an occasion, and keeps the clock silent', () => {
    expect(ConsequencePolicy.classify('+ at(party, green)', [], 'party')).toBe('covered');
    expect(ConsequencePolicy.classify('+ engaged_in(party, riddle)', [], 'party')).toBe('deferred');
    expect(ConsequencePolicy.classify('- untilDark(clock) = 78', [], 'party')).toBe('silent');
    expect(ConsequencePolicy.classify('+ drove__paid(party)', [], 'party')).toBe('covered');
  });
  it('leaves a kernel fact of no class unclassified', () => {
    expect(ConsequencePolicy.tally(['+ knows(party, seam)', '+ omen(party)'], [], 'party'))
      .toEqual({ classes: new Map([['covered', 1]]), unclassified: ['+ omen(party)'] });
  });
});
