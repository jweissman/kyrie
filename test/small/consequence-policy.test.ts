import { describe, expect, it } from 'bun:test';
import type { ActConsequence } from '../../src/campaign/act-consequences';
import { ConsequencePolicy } from '../../src/campaign/consequence-policy';

// Every change an act commits is told, covered, merged, deferred or silent (the critical path review of 9 December):
// by the act's consequences where the engine tells it, by the kernel's table, or by a witness of its authored telling
// (a module's namespaced fact: the act that wrote it and said its words, or an observation perceived that reads it);
// a module's fact of no witness is assumed, and a kernel relation of none unclassified, for the census to count.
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
  });
  it('covers a module\'s fact only by a witness of its telling, and counts one of none as assumed', () => {
    const authored = { wrote: new Map([['drove__paid', 'drove__pay']]), perceived: new Map([['drove__seen', 'drove__o']]) };
    expect(ConsequencePolicy.witnessed('+ drove__paid(party)', [], 'party', authored))
      .toEqual({ class: 'covered', witness: 'act:drove__pay' });
    expect(ConsequencePolicy.witnessed('+ drove__seen(party)', [], 'party', authored))
      .toEqual({ class: 'covered', witness: 'observation:drove__o' });
    expect(ConsequencePolicy.witnessed('+ drove__owed(party)', [], 'party', authored))
      .toEqual({ class: 'assumed', witness: 'none' });
    const t = ConsequencePolicy.tally(['+ drove__owed(party)', '- untilDark(clock) = 78'], [], 'party', authored);
    expect([t.assumed, [...t.witnesses]]).toEqual([['drove__owed'], [['none', 1], ['kernel', 1]]]);
  });
  it('reads an event\'s authored telling: the act\'s changes where it said words, and what its perceptions read', () => {
    const call = (name: string) => ({ kind: 'call' as const, name, args: ['party'] });
    const act = { id: 'drove__pay', success: [{ kind: 'assert' as const, call: call('drove__paid') }], failure: [] };
    const o = { id: 'drove__o', place: 'yard', text: 'The drover nods.',
      when: { kind: 'not' as const, value: call('drove__owed') } };
    const module = { actions: [act], observations: [o] } as never;
    const a = ConsequencePolicy.authored(module, { action: 'drove__pay', result: 'success', response: 'Paid.',
      perceptions: [{ id: 'drove__o@yard' }] });
    expect([[...a.wrote], [...a.perceived]]).toEqual([[['drove__paid', 'drove__pay']], [['drove__owed', 'drove__o']]]);
    expect([...ConsequencePolicy.authored(module, { action: 'drove__pay', result: 'success' }).wrote]).toEqual([]);
  });
  it('leaves a kernel fact of no class unclassified', () => {
    expect(ConsequencePolicy.tally(['+ knows(party, seam)', '+ omen(party)'], [], 'party'))
      .toMatchObject({ classes: new Map([['covered', 1]]), unclassified: ['+ omen(party)'] });
  });
});
