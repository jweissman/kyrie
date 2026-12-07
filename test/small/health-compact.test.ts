import { describe, expect, it } from 'bun:test';
import { HealthCompact } from '../../scripts/health/compact';
import { HealthScoreModel, type HealthInput } from '../../scripts/health/score';

// `scripts/support health`'s default (the owner, 29 November: "the overall numbers, perf and the bigger drivers of the
// score for better or worse"): its drivers are the headline's own terms, what each part brings and what each cost
// takes, so that together they add up to the headline the trees read.
const input = (): HealthInput => ({
  // A cold round judged above 60 holds Experience off its clamp (the owner's verdict no longer weighs, 7 December).
  date: '2026-11-27', rounds: [{ date: '2026-11-26', session: 'one', total: 90, kind: 'reader', sha: 'a'.repeat(40),
    rubric: { id: 'first-hour', version: '1' }, criteria: {}, evidence: ['transcript'] }], p0: [],
  aspects: Array.from({ length: 6 }, (_, i) => ({ id: String(i + 1), name: `Aspect ${i + 1}`,
    capabilities: [{ id: 'met', title: 'Met', due: true, met: true }, { id: 'unmet', title: 'Unmet', due: true,
      met: i % 2 === 0 }] })),
  p1: [{ id: 'aged', status: 'open (4 Nov)', existedYesterday: true, aspect: 0 }],
  ratchets: [{ id: 'edges', name: 'Edges', count: 9, why: 'none permitted' }],
  start: { ms: 2500, source: 'a reading' },
  verdict: { date: '2026-11-27', fun: 6, fifth: false, said: 'getting there' },
  // A measure met, so that no tree is held at nothing by its clamp (the drivers add up where nothing is clamped).
  performance: [{ id: 'decision', label: 'a decision', target: 15, reading: 12 }],
});
describe("the health meter's default", () => {
  it('drives the headline by its own terms: what each part brings less what each cost takes', () => {
    const s = HealthScoreModel.compute(input());
    const better = HealthCompact.better(s), worse = HealthCompact.worse(s);
    const sum = [...better, ...worse].reduce((n, d) => n + d.points, 0);
    expect(sum).toBeCloseTo(s.headline, 6);
    expect(worse.map(d => d.what)).toEqual(['P1s over a week old', 'the start', 'Edges']);
    expect(better.every(d => d.points > 0) && worse.every(d => d.points < 0)).toBe(true);
  });
});
