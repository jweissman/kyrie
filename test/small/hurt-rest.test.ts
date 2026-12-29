import { describe, expect, it } from 'bun:test';
import { GlanceSituation } from '../../src/presentation/glance-situation';
import type { Candidate, Situation } from '../../src/presentation/promotion';

// A hurt company in a spent shop is led somewhere honest, never nothing (GlanceSituation.fallback): what mends them
// here (Outing), else the way out it came by; and nothing for a company unhurt (the first-level mage's walk, which had
// stood at two of five hit points in Levan's store with nothing led).
const cand = (choice: string, kind: Candidate['kind'], exit?: string): Candidate =>
  ({ choice, label: choice, command: choice, kind, whys: [], order: 0, marks: [], ...exit ? { exit } : {} });
const out = cand('go(shop_door,green)', 'way', 'exit:green'), rest = cand('rest(party)', 'rest');
const calm: Situation = { threat: false, warned: false, dark: false, settled: true, open: false, aimed: false };
const led = (turn?: { act?: Candidate }) => GlanceSituation.fallback([[out, rest]], { leadable: [], s: calm,
  ...turn ? { turn: { why: 'hurt' as const, said: '', ...turn } } : {} }, () => []).map(a => a.choice);
describe('a hurt company in a spent shop', () => {
  it('is led to rest where it can rest', () => { expect(led({ act: rest })).toEqual(['rest(party)']); });
  it('is led out the way it came where it cannot', () => { expect(led({})).toEqual(['go(shop_door,green)']); });
  it('is not led so whole', () => { expect(led()).toEqual([]); });
});
