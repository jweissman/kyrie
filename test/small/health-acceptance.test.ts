import { describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Acceptance } from '../../scripts/health/acceptance';
import { HealthScoreModel, type HealthInput } from '../../scripts/health/score';
import { QualityBands } from '../../scripts/quality/bands';

// The health meter's acceptance component (the owner, 28 November: "10% for any similar measurements we have
// already"): each instrument's measures as the instrument itself judges them, each instrument weighted alike.
const input = (): HealthInput => ({
  date: '2026-11-28', rounds: [], p0: [], p1: [], ratchets: [],
  aspects: Array.from({ length: 6 }, (_, i) => ({ id: String(i + 1), name: `Aspect ${i + 1}`,
    capabilities: [{ id: 'met', title: 'Met', due: true, met: true }] })),
});

describe('the health meter\'s acceptance component', () => {
  it('reads the experience gate\'s readings by its own bands, never re-timed', () => {
    const q = Acceptance.ofQuality({ turn: 141, leg: 107, slice: 33, start: null }, { turn: 94, leg: 53, slice: 32 },
      'tonight');
    expect(q.measures.map(m => [m.id, m.holds])).toEqual([['turn', true], ['leg', false], ['slice', false]]);
    expect(QualityBands.band('turn', 94)).toBe(141);
    expect(QualityBands.band('slice', 32)).toBe(32);
    expect(q.measures[0]!.said).toBe('141 against ≤ 141 (baseline 94)');
  });
  it('takes the world gate\'s verdicts, its reports aside, and the censuses at their contracts', () => {
    const w = Acceptance.ofQuantity([{ id: 'a', label: 'A', kind: 'band', value: 1, ok: true },
      { id: 'b', label: 'B', kind: 'down', value: 3, ok: false }, { id: 'c', label: 'C', kind: 'report', value: 2,
        ok: true }, { id: 'd', label: 'D', kind: 'up', value: null, ok: true }], 'tonight');
    expect(w.measures.map(m => m.id)).toEqual(['a', 'b']);
    const c = Acceptance.ofCensuses([{ id: 'offer', label: 'Offer', count: 0, path: 'x' },
      { id: 'focus', label: 'Focus', count: 8, path: 'y' }], { strict: true, passed: true, bare: 0, unjustified: 0 });
    expect(c.measures.map(m => [m.id, m.holds, m.effort])).toEqual([['offer', true, 1], ['focus', false, 8],
      ['atlas-strict', true, undefined]]);
    expect(Acceptance.ofCensuses([], { strict: false, passed: true, bare: 0, unjustified: 0 }).measures).toEqual([]);
  });
  it('weighs each instrument read alike, leaves one not read out, and gives the headline its tenth', () => {
    const data = input();
    data.acceptance = [
      { id: 'quality', name: 'Q', source: 's', measures: [{ id: 'a', label: 'A', holds: true, said: '' },
        { id: 'b', label: 'B', holds: false, said: '' }] },
      { id: 'quantity', name: 'W', source: 's', measures: [] },
      { id: 'censuses', name: 'C', source: 's', measures: [{ id: 'c', label: 'C', holds: true, said: '' }] },
    ];
    const result = HealthScoreModel.compute(data);
    expect(result.acceptance.value).toBe(75);
    expect(result.acceptance.instruments.map(i => i.value)).toEqual([50, null, 100]);
    expect(result.headline).toBeCloseTo(0.45 * 0 + 0.45 * 100 + 0.1 * 75);
    const move = result.moves.find(m => m.text === 'Bring within its band "B"');
    expect(move?.points).toBeCloseTo(10 / 2 / 2);
    expect(HealthScoreModel.weights.cold + HealthScoreModel.weights.feature + HealthScoreModel.weights.acceptance)
      .toBeCloseTo(1);
  });
  it('reads tonight\'s readings where the nightly names them, and says an instrument not read', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-health-acceptance-'));
    try {
      mkdirSync(join(root, 'scripts/quality'), { recursive: true });
      writeFileSync(join(root, Acceptance.quality), JSON.stringify({ ci: { turn: 94 }, local: { turn: 121 } }));
      writeFileSync(join(root, 'q.json'), JSON.stringify({ turn: 150 }));
      writeFileSync(join(root, 'w.json'), JSON.stringify({ at: '2026-11-28T08:00:00Z',
        rows: [{ id: 'a', label: 'A', kind: 'band', value: 1, ok: true }] }));
      const none = Acceptance.read(root, {});
      expect(none.map(i => [i.id, i.measures.length])).toEqual([['quality', 0], ['quantity', 0], ['censuses', 0]]);
      const ci = Acceptance.read(root, { CI: '1', QUALITY_READINGS: join(root, 'q.json'),
        QUANTITY_READINGS: join(root, 'w.json') });
      expect(ci[0]!.measures[0]!.holds).toBe(false); // 150 past 94 × 1.5
      expect(Acceptance.read(root, { QUALITY_READINGS: join(root, 'q.json') })[0]!.measures[0]!.holds).toBe(true);
      expect(ci[1]!.source).toBe('tonight\'s verdicts (2026-11-28)');
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});
