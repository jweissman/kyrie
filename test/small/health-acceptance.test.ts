import { describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Acceptance } from '../../scripts/health/acceptance';
import { HealthScoreModel, type HealthInput } from '../../scripts/health/score';
import { HealthTrees } from '../../scripts/health/trees';
import { QualityBands } from '../../scripts/quality/bands';
import { QualityBaseline } from '../../scripts/quality/baseline';

// The health meter's acceptance component (the owner, 28 November: "10% for any similar measurements we have
// already"): each instrument's measures as the instrument itself judges them, each instrument weighted alike.
const input = (): HealthInput => ({
  date: '2026-11-28', rounds: [], p0: [], p1: [], ratchets: [],
  aspects: Array.from({ length: 6 }, (_, i) => ({ id: String(i + 1), name: `Aspect ${i + 1}`,
    capabilities: [{ id: 'met', title: 'Met', due: true, met: true }] })),
});

describe('the health meter\'s acceptance component', () => {
  it('only writes quality measurements that improve their existing limits', () => {
    const kept = { start: 100, page: 10 }, read = { start: 120, page: 8, case: 20, turn: 20, heap: null };
    expect(QualityBaseline.improvements('ci', kept, read)).toEqual({ 'quality.ci.page': { direction: 'min', value: 8 } });
    // One not held yet begins to be where it is named (--only=case), and no reported one ever does.
    expect(QualityBaseline.improvements('ci', kept, read, ['case', 'turn'])).toEqual({
      'quality.ci.page': { direction: 'min', value: 8 }, 'quality.ci.case': { direction: 'min', value: 20 } });
  });
  it('reads the experience gate\'s readings by its own bands, never re-timed', () => {
    // The milliseconds of a turn are only reported (OR-12855), and are no share of what is held.
    const q = Acceptance.ofQuality({ case: 141, page: 107, slice: 33, start: null, turn: 900 },
      { case: 94, page: 53, slice: 32, turn: 60 }, 'tonight');
    expect(q.measures.map(m => [m.id, m.holds])).toEqual([['case', true], ['page', false], ['slice', false]]);
    expect(QualityBands.band('case', 94)).toBe(141);
    expect(QualityBands.band('slice', 32)).toBe(32);
    const words = QualityBaseline.read().ci.wordsOnly;
    expect(words).toBe(0);
    expect(QualityBands.holds('wordsOnly', 0, words)).toBe(true);
    expect(QualityBands.holds('wordsOnly', 1, words)).toBe(false);
    expect(q.measures[0]!.said).toBe('141 against ≤ 141 (baseline 94)');
  });
  it('takes the world gate\'s verdicts, its reports aside, and the censuses at their contracts', () => {
    const w = Acceptance.ofQuantity([{ id: 'a', label: 'A', kind: 'band', value: 1, ok: true },
      { id: 'b', label: 'B', kind: 'down', value: 3, ok: false }, { id: 'c', label: 'C', kind: 'report', value: 2,
        ok: true }, { id: 'd', label: 'D', kind: 'up', value: null, ok: true }], 'tonight');
    expect(w.measures.map(m => m.id)).toEqual(['a', 'b']);
    const c = Acceptance.ofParity([{ id: 'offer', label: 'Offer', count: 0, path: 'x' },
      { id: 'focus', label: 'Focus', count: 8, path: 'y' }]);
    expect(c.measures.map(m => [m.id, m.holds, m.effort])).toEqual([['offer', true, 1], ['focus', false, 8]]);
    expect(Acceptance.ofAtlas({ strict: true, passed: true, bare: 0, unjustified: 0 }).measures.map(m => m.holds))
      .toEqual([true]);
    expect(Acceptance.ofAtlas({ strict: false, passed: true, bare: 0, unjustified: 0 }).measures).toEqual([]);
  });
  it('weighs each instrument read alike, leaves one not read out, and gives each tree its tenth', () => {
    const data = input();
    data.acceptance = [
      { id: 'quality', name: 'Q', source: 's', measures: [{ id: 'a', label: 'A', holds: true, said: '' },
        { id: 'b', label: 'B', holds: false, said: '' }] },
      { id: 'quantity', name: 'W', source: 's', measures: [] },
      { id: 'parity', name: 'C', source: 's', measures: [{ id: 'c', label: 'C', holds: true, said: '' }] },
    ];
    const result = HealthScoreModel.compute(data);
    expect(result.acceptance.value).toBe(75);
    expect(result.acceptance.instruments.map(i => i.value)).toEqual([50, null, 100]);
    // The quality gate and the parity censuses are Game's; the world gate, not read, World's.
    expect(result.trees.map(t => [t.id, t.acceptance.value])).toEqual([['experience', null], ['game', 75],
      ['world', null]]);
    // Experience: no verdict, no round; Game, no performance read and its gate's two fifths; World, its gate not read
    // (coverage is no part of any tree).
    expect(result.headline).toBeCloseTo((0 + 0.4 * 75 + 0) / 3);
    const move = result.moves.find(m => m.text === 'Bring within its band "B"');
    expect([move?.tree, move?.points]).toEqual(['game', 40 / 2 / 2 / 3]);
    for (const t of HealthTrees.all) {
      const w = HealthTrees.weights(t);
      expect(w.owner + w.cold + w.feature + w.performance + w.acceptance).toBeCloseTo(1);
    }
  });
  it('reads tonight\'s readings where the nightly names them, and says an instrument not read', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-health-acceptance-'));
    try {
      mkdirSync(join(root, 'scripts/quality'), { recursive: true });
      writeFileSync(join(root, Acceptance.quality), JSON.stringify({ ci: { case: 94 }, local: { case: 121 } }));
      writeFileSync(join(root, 'q.json'), JSON.stringify({ case: 150 }));
      writeFileSync(join(root, 'w.json'), JSON.stringify({ at: '2026-11-28T08:00:00Z',
        rows: [{ id: 'a', label: 'A', kind: 'band', value: 1, ok: true }] }));
      const none = Acceptance.read(root, {});
      expect(none.map(i => [i.id, i.measures.length])).toEqual([['quality', 0], ['quantity', 0], ['parity', 0],
        ['atlas', 0]]);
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

// The owner, 28 November, evening: three trees (Experience, Game, World), each with its own meter and gains, and cold
// play judged above a baseline ("a 7.5/10 should be less than 50% of the way to a perfect score").
describe('the health meter\'s three trees', () => {
  it('judges cold play only above sixty, linearly', () => {
    expect([50, 60, 75, 80, 100].map(t => HealthTrees.harsh(t))).toEqual([0, 0, 37.5, 50, 100]);
  });
  it('charges each P1 and ratchet to its tree, the start to Experience, and keeps each tree\'s gains', () => {
    const data = input();
    data.rounds = [{ date: '2026-11-28', session: 's', total: 80, kind: 'reader', rubric: 'first-hour v1', client: 'the page' }];
    data.p1 = [{ id: 'talk', status: 'open (1 Nov)', existedYesterday: true, aspect: 3 },
      { id: 'world', status: 'open (1 Nov)', existedYesterday: true, aspect: 1 },
      { id: 'nowhere', status: 'open (1 Nov)', existedYesterday: true }];
    data.ratchets = [{ id: 'slice', name: 'Slice', why: 'zero', count: 30 },
      { id: 'layers', name: 'Layers', why: 'zero', count: 9, tree: 'game', engine: true },
      { id: 'stranded', name: 'Stranded', why: 'zero', count: 9, tree: 'world' }];
    data.start = { ms: 3000, source: 'tonight' };
    const r = HealthScoreModel.compute(data), [e, g, w] = r.trees;
    expect(r.p1.defects.map(d => d.tree)).toEqual(['experience', 'world', 'game']);
    expect(r.debt.ratchets.filter(x => x.id.startsWith('slice')).map(x => [x.tree, x.count]))
      .toEqual([['experience', 1], ['game', 1], ['world', 1]]);
    expect([e!.cold, e!.start, g!.start, g!.engine?.cost, w!.debt]).toEqual([50, 2, 0, 0.7, 0.9]);
    // cold play (with the owner's half since 7 December) less a P1 27 days, its slice, the start
    expect(e!.value).toBeCloseTo((0.5 + 0.4) * 50 - 2 - 0.2 - 2);
    expect(r.headline).toBeCloseTo((e!.value + g!.value + w!.value) / 3);
    expect(e!.moves.every(m => m.tree === 'experience') && g!.largest.every(m => m.tree === 'game')).toBe(true);
    expect(e!.moves.map(m => m.text)).toContain('Close or split talk');
  });
});
