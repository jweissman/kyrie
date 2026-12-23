import { expect, it } from 'bun:test';
import { CompanyLodging } from '../../src/presentation/company-lodging';
import type { Candidate } from '../../src/presentation/promotion';

// A hurt company in shelter is led to a rest that rests, never to one it has nothing to eat for, which only says that
// it cannot be had (care.kyr's rest_unfed): searched in the pit under the mill, its food gone, it was led to that row
// over and over (the led life on talirawe under the capture's contract, 28 December; OR-10885).
const row = (does: string, more: Partial<Candidate> = {}) => ({ choice: does, does, kind: 'rest', whys: [], ...more }) as
  unknown as Candidate;
const led = (cands: Candidate[]) => CompanyLodging.rest(cands, { hurt: new Set(['Hild']), settled: true },
  { gild: c => c.choice, wayOut: c => c.choice });

it('leads the hurt to a rest that rests, or out, never to one with nothing to eat', () => {
  expect(led([row('rest_unfed'), row('rest')])).toEqual(['rest']);
  expect(led([row('rest_unfed'), row('go', { kind: 'way', exit: 'stair' })])).toEqual(['go']);
  expect(led([row('rest_unfed')])).toEqual([]);
});
