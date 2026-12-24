import { describe, expect, it } from 'bun:test';
import { GlanceSituation } from '../../src/presentation/glance-situation';
import { Promotion, type Candidate, type Situation } from '../../src/presentation/promotion';
import type { Why } from '../../src/presentation/glance-types';

// The aim followed waiting on what is beyond the company, its own ways are led by nothing (AimContinuity.besides). They
// had held the two places the four have for ways, so that once they were taken off nothing led at all, in a town the
// company had never seen (a mage in Quillet, her aim's barrow beyond her: the-first-level-led-on).
const calm: Situation = { threat: false, warned: false, dark: false, settled: true, open: false, aimed: true };
const way = (choice: string, whys: Why[], order: number): Candidate =>
  ({ choice, label: choice, kind: 'way', whys, order, marks: [], subject: choice });
const home = way('home', ['named'], 0), barrow = way('barrow', ['named'], 1);
const cottage = way('cottage', ['unvisited'], 2), road = way('road', [], 3);
const led = (leadable: Candidate[]) => GlanceSituation.fallback([leadable], { hurt: new Set(), settled: true, leadable,
  s: calm }, () => []).map(a => [a.choice, a.why]);

describe('the aim followed waits', () => {
  it('and what the place has besides its ways leads, where they had held both places', () => {
    const all = [home, barrow, cottage, road];
    expect(Promotion.pick(all, calm).map(a => a.choice)).toEqual(['home', 'barrow']);
    expect(led(all)).toEqual([['cottage', 'unvisited']]);
  });
  it('and a place with nothing besides leads by no bare way', () => {
    expect(led([home, barrow, road])).toEqual([]);
  });
});
