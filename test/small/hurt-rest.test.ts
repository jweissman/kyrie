import { describe, expect, it } from 'bun:test';
import { CompanyLodging } from '../../src/presentation/company-lodging';
import { Promotion as P, type Candidate } from '../../src/presentation/promotion';

// A hurt company in a spent shop is led somewhere honest, never nothing (CompanyLodging.rest): a rest it can take
// here, else the way out it came by; and nothing for a company unhurt, or out of a settlement (the first-level mage's
// walk, which had stood at two of five hit points in Levan's store with nothing led).
const cand = (choice: string, kind: Candidate['kind'], exit?: string): Candidate =>
  ({ choice, label: choice, command: choice, kind, whys: [], order: 0, marks: [], ...exit ? { exit } : {} });
const out = cand('go(shop_door,green)', 'way', 'exit:green'), rest = cand('rest(party)', 'rest');
const hurt = { hurt: new Set(['mage']), settled: true };
describe('a hurt company in a spent shop', () => {
  it('is led to rest where it can rest', () => {
    expect(CompanyLodging.rest([out, rest], hurt, P).map(a => a.choice)).toEqual(['rest(party)']);
  });
  it('is led out the way it came where it cannot', () => {
    expect(CompanyLodging.rest([out], hurt, P).map(a => a.choice)).toEqual(['go(shop_door,green)']);
  });
  it('is not led so whole, or in the wild', () => {
    expect(CompanyLodging.rest([out, rest], { hurt: new Set(), settled: true }, P)).toEqual([]);
    expect(CompanyLodging.rest([out, rest], { ...hurt, settled: false }, P)).toEqual([]);
  });
});
