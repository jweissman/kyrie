import { describe, expect, it } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HealthScoreModel, type HealthInput } from '../../scripts/health/score';
import { HealthReport } from '../../scripts/health/report';
import { HealthRead } from '../../scripts/health/read';
import { HealthPace } from '../../scripts/health/pace';
import type { ColdRound } from '../../scripts/health/cold-play';

const round = (date: string, session: string, total: number): ColdRound => ({
  date, session, total, kind: 'reader', sha: 'a'.repeat(40), rubric: { id: 'first-hour', version: '1' },
  criteria: {}, evidence: ['transcript'],
});
const input = (): HealthInput => ({
  date: '2026-11-27',
  rounds: [round('2026-11-05', 'expired', 100), round('2026-11-25', 'one', 60)],
  aspects: Array.from({ length: 6 }, (_, i) => ({ id: String(i + 1), name: `Aspect ${i + 1}`,
    capabilities: [{ id: 'old-met', title: 'Met', due: true, met: true },
      { id: 'old-missing', title: 'Missing', due: true, met: false },
      { id: 'new', title: 'New', due: false, met: false }] })),
  p0: ['OR-900'],
  p1: [{ id: 'grace', status: 'open (24 Nov)', existedYesterday: true },
    { id: 'aged', status: 'open (4 Nov)', existedYesterday: true },
    { id: 'undated', status: 'open', existedYesterday: true },
    { id: 'new', status: 'open', existedYesterday: false }],
  ratchets: [{ id: 'edges', name: 'Edges', count: 1, why: 'none permitted' }],
});

describe('project health calculation', () => {
  it('uses mature asks and recent independent rounds, with grace and undated P1s', () => {
    const result = HealthScoreModel.compute(input());
    expect(result.verified).toBe(false);
    expect([result.cold.mean, result.cold.value]).toEqual([60, 0]); // only above 60 counts
    expect(result.feature.value).toBe(50);
    expect(result.feature.aspects.map(a => a.value)).toEqual([50, 50, 50, 50, 50, 50]);
    expect(result.p1.defects.map(d => d.cost)).toEqual([0, 2, 1, 0]);
    expect(result.debt.cost).toBe(0.2); // one finding: 0.7 × log10(2)
    // The sum of the trees' thirds: Experience nothing (no verdict and no cold round: its aspect's coverage is no part
    // of it); Game its aspects less the P1s and the ratchet; World.
    // Coverage is no part of any tree (the owner, 30 November): Game reads nothing but what it pays, World nothing.
    expect(result.trees.map(t => t.value)).toEqual([0, 0, 0]);
    expect(result.trees.map(t => t.raw)).toEqual([0, -3.2, 0]);
    expect(result.headline).toBe(0);
    expect(result.p0).toEqual(['OR-900']);
  });
  it('applies the exact seven- and fourteen-day boundaries and caps P1 cost', () => {
    expect([6, 7, 20, 21, 34, 35, 100].map(days => HealthScoreModel.defect({
      id: 'x', status: `open (${new Date(Date.parse('2026-11-27T00:00:00Z') - days * 86_400_000)
        .toISOString().slice(0, 10)})`, existedYesterday: true,
    }, '2026-11-27').cost)).toEqual([0, 1, 1, 2, 2, 3, 3]);
    expect(HealthScoreModel.statusDate('open (20 Nov): evidence from 11 Nov', '2026-11-27')).toBe('2026-11-20');
    expect(HealthScoreModel.statusDate('open: evidence from 11 Nov', '2026-11-27')).toBe('2026-11-11');
    expect(HealthScoreModel.statusDate('open with no date', '2026-11-27')).toBeNull();
    expect(HealthScoreModel.statusDate('open (Dec 31)', '2027-01-01')).toBe('2026-12-31');
    expect(HealthScoreModel.statusDate('open (November 19, 2025)', '2026-11-27')).toBe('2025-11-19');
  });
  it('clamps both ends, while new undated discoveries cost nothing on filing day', () => {
    const low = input();
    low.p1 = Array.from({ length: 180 }, (_, i) => ({ id: String(i), status: 'open', existedYesterday: true,
      aspect: [3, 0, 1][i % 3] }));
    expect(HealthScoreModel.compute(low).headline).toBe(0);
    const high = input();
    high.rounds = [round('2026-11-27', 'a', 100), round('2026-11-26', 'b', 100), round('2026-11-25', 'c', 100)];
    high.aspects.forEach(a => { a.capabilities = [{ id: 'met', title: 'Met', due: true, met: true }]; });
    high.p1 = [];
    high.ratchets = [];
    high.verdict = { date: '2026-11-27', fun: 10, fifth: true, said: 'a joy' };
    high.acceptance = ['atlas', 'quality', 'quantity'].map(id => ({ id, name: id, source: 'tonight',
      measures: [{ id: 'm', label: 'M', holds: true, said: '' }] }));
    high.performance = [{ id: 'decision', label: 'a decision', target: 15, reading: 12 }];
    expect(HealthScoreModel.compute(high).headline).toBe(100);
    expect(HealthScoreModel.compute(high).verified).toBe(true);
    expect(HealthScoreModel.clamp(105)).toBe(100);
  });
  it('weights the six aspects equally rather than weighting their capability counts', () => {
    const data = input();
    data.aspects[0]!.capabilities = [{ id: 'a', title: 'A', due: true, met: false }];
    data.aspects.slice(1).forEach(a => {
      a.capabilities = Array.from({ length: 10 }, (_, i) => ({ id: String(i), title: 'Met', due: true, met: true }));
    });
    expect(HealthScoreModel.compute(data).feature.value).toBeCloseTo(100 * 5 / 6);
  });
  it('does not charge the slice ratchet for P0s or for P1s newly filed today', () => {
    const data = input();
    data.p0 = ['OR-900'];
    data.p1 = [{ id: 'OR-901', status: 'open', existedYesterday: false }];
    data.ratchets = [{ id: 'slice', name: 'Slice', count: 10, why: 'release gate' }];
    const result = HealthScoreModel.compute(data);
    expect(result.debt.cost).toBe(0);
    expect(result.debt.ratchets[0]).toMatchObject({ recorded: 10, count: 0 });
    data.p1[0]!.existedYesterday = true;
    expect(HealthScoreModel.compute(data).debt.cost).toBe(0.2);
  });
  it('takes a point for each second past one that a new world takes to start, as the gate measured it', () => {
    const verdict = { date: '2026-11-27', fun: 10, fifth: true, said: 'a joy' };
    const based = HealthScoreModel.compute({ ...input(), verdict }), base = based.headline;
    const slow = { ...input(), verdict };
    slow.start = { ms: 4900, source: 'scripts/quality/baseline.json, ci.start' };
    const result = HealthScoreModel.compute(slow);
    expect(result.start.cost).toBeCloseTo(3.9);
    // Experience's cost, read below the clamp (its fixture reaches 100 since cold play carries Experience whole)
    expect(result.trees[0]!.raw).toBeCloseTo(based.trees[0]!.raw - 3.9);
    expect(HealthScoreModel.said(result.start)).toBe('start 4.9 s: −3.9');
    slow.start = { ms: 800, source: 'tonight' };
    expect(HealthScoreModel.compute(slow).start.cost).toBe(0);
    const none = HealthScoreModel.compute({ ...input(), verdict, start: null });
    expect([none.start.ms, none.start.cost, none.headline]).toEqual([null, 0, base]);
    expect(HealthScoreModel.said(none.start)).toBe('start: no reading, no penalty');
    const low = input();
    low.p1 = Array.from({ length: 100 }, (_, i) => ({ id: String(i), status: 'open', existedYesterday: true,
      aspect: i % 2 }));
    low.start = { ms: 60_000, source: 'tonight' };
    expect(HealthScoreModel.compute(low).headline).toBe(0);
  });
  it('reads the start from the gate\'s readings tonight, else the kept CI baseline, never timing it itself', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-health-start-'));
    const was = process.env.QUALITY_READINGS;
    try {
      delete process.env.QUALITY_READINGS;
      expect(HealthRead.start(root)).toBeNull();
      mkdirSync(join(root, 'scripts/quality'), { recursive: true });
      writeFileSync(join(root, HealthRead.quality), JSON.stringify({ ci: { start: 5361 }, local: { start: 5126 } }));
      expect(HealthRead.start(root)).toEqual({ ms: 5361, source: 'scripts/quality/baseline.json, ci.start' });
      process.env.QUALITY_READINGS = join(root, 'readings.json');
      writeFileSync(process.env.QUALITY_READINGS, JSON.stringify({ start: 4321, turn: 90 }));
      expect(HealthRead.start(root)?.ms).toBe(4321);
    } finally {
      if (was === undefined) { delete process.env.QUALITY_READINGS; } else { process.env.QUALITY_READINGS = was; }
      rmSync(root, { recursive: true });
    }
  });
  it('refuses to count one ratchet twice under different names', () => {
    const target = { id: 'a', name: 'First', path: 'example.json', field: 'count', why: 'zero' };
    expect(() => HealthRead.ratchets([target, { ...target, id: 'b', name: 'Second' }]))
      .toThrow('Duplicate zero-target ratchet');
  });
  it('counts ledger edge families and refuses a missing or invalid family', () => {
    expect(HealthRead.sumPrefix({ 'layers.first': { value: 1 }, 'layers.gone': { value: 0 } }, 'layers')).toBe(1);
    expect(() => HealthRead.sumPrefix({}, 'layers')).toThrow();
    expect(() => HealthRead.sumPrefix({ 'layers.bad': { value: -1 } }, 'layers')).toThrow();
  });
  it('explains expired rounds, a P1 leaving grace, and a rising ratchet', () => {
    const before = input(), after = input();
    before.date = '2026-11-26';
    before.rounds = [round('2026-11-06', 'expired', 100)];
    after.rounds = before.rounds;
    before.p1 = [{ id: 'OR-900', status: 'open (20 Nov)', existedYesterday: true }];
    after.p1 = before.p1;
    before.ratchets[0]!.count = 0;
    const old = { date: before.date, sha: 'a'.repeat(40), sources: {}, historyReferences: { grace: '', yesterday: '' },
      components: HealthScoreModel.compute(before) };
    const now = { ...old, date: after.date, components: HealthScoreModel.compute(after) };
    expect(HealthReport.reasons(old, now)).toEqual([
      'cold-play round 2026-11-06 reader expired', 'OR-900 passed its grace (0 → 1)', 'Edges rose (0 → 1)',
    ]);
    expect(HealthReport.trend([old], now).join('\n')).toContain('fell:');
  });
  it('finds requests in the register snapshot at the UTC cutoff', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-health-history-'));
    try {
      mkdirSync(join(root, 'doc/architecture'), { recursive: true });
      execFileSync('git', ['init', '-q', root]);
      const file = join(root, 'doc/architecture/open-register.md');
      const header = '| ID | What | Status | Pri |\n|---|---|---|---|\n';
      writeFileSync(join(root, 'doc/architecture/register-archive.md'), header);
      writeFileSync(join(root, 'doc/architecture/register-kinds.json'), '{"rows":{},"blockedBy":{}}');
      writeFileSync(file, `${header}| OR-701 | First request | open | P1 |\n`);
      execFileSync('git', ['add', '.'], { cwd: root });
      const commit = (date: string) => execFileSync('git', ['-c', 'user.name=Test',
        '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-qm', date, '-m',
        'Co-authored-by: copilot-swe-agent[bot] <198982749+Copilot@users.noreply.github.com>'], { cwd: root,
        env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } });
      commit('2026-11-19T12:00:00Z');
      writeFileSync(file, `${header}| OR-701 | First request | open | P1 |\n| OR-702 | New request | open | P1 |\n`);
      execFileSync('git', ['add', '.'], { cwd: root });
      commit('2026-11-20T12:00:00Z');
      expect([...HealthRead.before('2026-11-20', root).ids]).toEqual(['OR-701']);
      expect([...HealthRead.before('2026-11-21', root).ids]).toEqual(['OR-701', 'OR-702']);
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});

// The owner, 28 November: an aspect with nothing due reads "nothing asked", not 100 (III Simulation had read 100,
// 0 of 0).
describe('project health, an aspect asked nothing', () => {
  it('reads an aspect with nothing due as nothing asked, outside the mean, never a vacuous 100', () => {
    const data = input();
    data.aspects[2]!.capabilities = [{ id: 'new', title: 'New', due: false, met: false }];
    const result = HealthScoreModel.compute(data);
    expect(result.feature.aspects[2]).toMatchObject({ value: null, eligible: 0 });
    expect(result.feature.value).toBe(50);
    data.aspects[0]!.capabilities = [{ id: 'a', title: 'A', due: true, met: true }];
    expect(HealthScoreModel.compute(data).feature.value).toBe(60);
    const none = input();
    none.rounds = [round('2026-11-27', 'a', 90), round('2026-11-26', 'b', 90), round('2026-11-25', 'c', 90)];
    none.aspects.forEach(a => { a.capabilities = []; });
    const unasked = HealthScoreModel.compute(none);
    expect([unasked.feature.value, unasked.verified]).toEqual([null, false]);
    // 90 judged above 60 is 75; cold play carries the owner's half too since 7 December; Game pays past nothing
    expect(unasked.headline).toBeCloseTo((0.5 + 0.4) * 75 / 3);
    none.rounds = [];
    const old = { date: none.date, sha: 'a'.repeat(40), sources: {}, historyReferences: { grace: '', yesterday: '' },
      components: HealthScoreModel.compute(none) };
    const sources = Object.fromEntries(['scripts/health/cold-play.ts', 'doc/architecture/feature-map.json',
      'doc/architecture/feature-census.json', 'doc/architecture/open-register.md', 'doc/architecture/register-kinds.json',
      'doc/architecture/mission-22/planning.json'].map(path => [path, 'b'.repeat(40)]));
    // Its words alone: nothing read of the repository beyond the snapshot (HealthReading).
    const unread = { performance: () => [], pace: (d: string) => HealthPace.of([], d), hypotheses: () => [] };
    const text = HealthReport.render({ ...old, sources }, [], unread).join('\n');
    expect(text).toContain('Feature health: no reading, nothing asked of any aspect');
    expect(text).toContain('1 Aspect 1: nothing asked');
  });
});
describe('project health, the owner\'s verdict', () => {
  // The owner, 29 November, had Experience read their last verdict of play, half of it and capped by it; the owner,
  // 7 December: humans are never the gate. The verdict is read and shown, never weighed nor capping: cold play carries
  // Experience whole.
  it('reads the owner\'s verdict, and neither weighs Experience by it nor caps it', () => {
    const perfect = input();
    perfect.rounds = [round('2026-11-27', 'a', 100), round('2026-11-26', 'b', 100), round('2026-11-25', 'c', 100)];
    perfect.p1 = []; perfect.ratchets = [];
    const glad = HealthScoreModel.compute({ ...perfect, verdict: { date: '2026-11-27', fun: 10, fifth: true, said: '' } });
    const sad = HealthScoreModel.compute({ ...perfect, verdict: { date: '2026-11-27', fun: 2, fifth: false, said: '' } });
    expect(glad.trees[0]!.value).toBeCloseTo((0.5 + 0.4) * 100);
    expect(sad.trees[0]!.value).toBeCloseTo(glad.trees[0]!.value);
    expect(sad.trees[0]!.owner).toBe(20);
  });
});
