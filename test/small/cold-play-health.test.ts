import { describe, expect, it } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HealthScoreModel } from '../../scripts/health/score';
import { Played } from '../../scripts/health/played';
import { ColdPlay, type ColdRound } from '../../scripts/health/cold-play';
import { ColdRuns } from '../../scripts/health/cold-runs';

const round = (date: string, session: string): ColdRound => ({
  date, session, sha: 'a'.repeat(40), kind: 'reader', rubric: { id: 'first-hour', version: '1' },
  criteria: Object.fromEntries(ColdPlay.criteria.map(key => [key, { score: 3, max: 4 }])),
  total: 75, evidence: ['doc/cold-play/rubric.md'],
});

describe('cold-play evidence', () => {
  it('counts attempts and numbered findings, withholding scores when basic elements failed', () => {
    const inputs = '> look\n> press Wait\n> key T\n> shot\n> hold Set out';
    const judgment = '# FAILED RUN\n1. P1\n**2. P2–3: said in bold**\n## Lesser faults\n1. P3';
    const review = { depth: 'town', families: [2, 3], clarity: 7, continuation: 8, passed: true };
    const run = Played.run('abc', inputs, judgment, review)!;
    expect(Played.run('abc', inputs, '# FAILED RUN\n## 1. An act\n- P1\n## 2. A key\n1. P2', { families: [1, 3] })!.failures)
      .toBe(2);
    expect(run.inputs).toBe(3);
    expect(run.failures).toBe(2);
    expect(run.scores).toBeUndefined();
    expect(Played.run('def', '', judgment, review)).toBeUndefined();
    expect(Played.run('ghi', inputs, '', {})).toBeUndefined();
    const passed = Played.run('jkl', '> press Enter', '# PASSED RUN', review)!;
    const said = Played.describe('careful-reader', [run, run, run, passed, run, passed]);
    expect(said).toContain('40.0 findings per 100 inputs (previous three 66.7)');
    expect(said).toContain('reckoning 20.0, acts 20.0');
    expect(said).toContain('7/8, 7/8');
    expect(said).toContain('through jkl');
  });
  it('reads the two marks a player gives in the place of clarity, and an older run\'s one as it was (OR-12666)', () => {
    const scored = (note: object) => Played.run('abc', '> press Enter', '# PASSED RUN', { passed: true, ...note })!;
    const older = scored({ clarity: 7, continuation: 8 }), newer = scored({ followed: 8, found: 6, continuation: 7 });
    expect(older.scores).toEqual([7, 8]);
    expect(newer.scores).toEqual([8, 6, 7]);
    expect(scored({ followed: 8, continuation: 7 }).scores).toBeUndefined();
    const said = Played.describe('careful-reader', [older, newer, newer]);
    expect(said).toContain('clarity/continuation out of ten 7/8, followed/found/continuation out of ten 8/6/7, 8/6/7');
  });
  it('counts the judge\'s own list of failures, and none of what the judge would do about them (OR-11281)', () => {
    const judged = (text: string) => Played.run('abc', '> press Wait', text, {})?.failures;
    expect(judged('# FAILED RUN\n## The score\n1. a mark\n## Failures of the basic elements\n1. P1\n2. P2\n'
      + '## Would have scored\n1. a mark\n## What would most raise this run\n1. More gold\n2. Fewer words')).toBe(2);
    expect(judged('# FAILED RUN\n# Judge: run 1\n1. P1\n2. P2\n3. P3\n## What would raise it\n1. More gold')).toBe(3);
  });
  it('scores all recent judged rounds on the latest rubric across both records (OR-9222)', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-judged-')), today = '2026-11-27';
    try {
      for (const path of [ColdPlay.directory, ColdPlay.kinds]) { mkdirSync(join(root, path), { recursive: true }); }
      writeFileSync(join(root, ColdPlay.kinds, 'reader.md'), '');
      const old = { ...round('2026-11-25', 'old'), evidence: [`${ColdPlay.kinds}/reader.md`] };
      writeFileSync(join(root, ColdPlay.directory, '2026-11-25-reader.json'), JSON.stringify(old));
      for (const [i, score] of [90, 50, 70, 30, null].entries()) {
        const dir = join(root, ColdPlay.judgedIn, `2026-11-28-reader-${i}`);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'about.txt'), `on the reference loop's version 2`);
        writeFileSync(join(dir, 'judge.md'), score === null ? '# FAILED RUN' : `TOTAL: ${score} / 100`);
      }
      const rounds = ColdPlay.judged(root);
      expect(rounds).toHaveLength(5);
      const aspects = Array.from({ length: 6 }, (_, i) => ({ id: String(i), name: String(i), capabilities: [] }));
      const result = HealthScoreModel.compute({ date: today, rounds, aspects, p0: [], p1: [], ratchets: [] });
      expect(result.cold.rounds.map(r => r.total)).toEqual([90, 50, 70, 30]);
      expect(result.cold.mean).toBe(60);
      expect(ColdPlay.ready(result.cold.rounds)).toBe(true);
      expect(ColdPlay.failed(root, today)).toBe(1);
      expect(ColdPlay.latest(rounds, '2026-12-19')).toEqual([]);
    } finally { rmSync(root, { recursive: true }); }
  });

  it('says of version 3 how many runs had no basic fault and what those scored, apart from older rounds', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-runs-'));
    try {
      const kept: [string, string, string][] = [
        ['2026-12-19-reader-hole', '2026-12-19T01:00:00Z\non the reference loop\'s version 2', 'TOTAL: 39 / 100'],
        ['2026-12-29-reader-v3-2', '2026-12-29T09:00:00Z', '# PASSED RUN: reader\nTOTAL: 66 / 100'],
        ['2026-12-28-reader-v3-1', '2026-12-28T09:00:00Z', '# Judge: reader\n\n## FAILED RUN\n## Failures of the basic elements\n'
          + '1. **The gold went round between two rooms.**\n2. **P9: false state: a freed man still roped.**\n'
          + '## Lesser faults\n1. **A line told twice.**']];
      for (const [session, begun, judge] of kept) {
        const dir = join(root, ColdPlay.judgedIn, session);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'about.txt'), `begun: ${begun}\n`);
        writeFileSync(join(dir, 'judge.md'), judge);
      }
      const runs = ColdRuns.read(root);
      expect(runs.map(r => [r.session, r.passed, r.total])).toEqual([['2026-12-28-reader-v3-1', false, undefined],
        ['2026-12-29-reader-v3-2', true, 66]]);
      expect(ColdRuns.said(runs)).toBe('1 of 2 without a basic fault, scored 66; 1 in a row');
      expect(runs[0]!.faults.map(f => f.kind)).toEqual(['the gold went round, or stopped without a word',
        'the world told what was not so, or forgot']);
      expect(ColdRuns.row([...runs, { ...runs[1]!, total: 60 }])).toBe(0);
    } finally { rmSync(root, { recursive: true }); }
  });

  it('rejects inconsistent totals and missing evidence', () => {
    const r = round('2026-11-27', 'a');
    expect(() => ColdPlay.validate({ ...r, total: 90 }, '2026-11-27-reader.json', '.')).toThrow();
    expect(() => ColdPlay.validate({ ...r, evidence: ['missing'] }, '2026-11-27-reader.json', '.')).toThrow();
    expect(() => ColdPlay.validate({ ...r, rubric: { id: 'unknown', version: '1' } },
      '2026-11-27-reader.json', '.')).toThrow();
  });

  it('reads the reference loop\'s fourteen criteria, and refuses a round of it missing one', () => {
    const loop = ColdPlay.rubrics['reference-loop']!['1']!;
    expect(loop).toHaveLength(14);
    expect(loop).toEqual(expect.arrayContaining(['return', 'variety', 'responsiveness', 'danger', 'prose', 'memory']));
    const r: ColdRound = { ...round('2026-12-03', 'loop'), rubric: { id: 'reference-loop', version: '1' },
      criteria: Object.fromEntries(loop.map(key => [key, { score: 2, max: 4 }])), total: 50 };
    expect(() => ColdPlay.validate(r, '2026-12-03-reader.json', '.')).not.toThrow();
    const short = Object.fromEntries(Object.entries(r.criteria).filter(([key]) => key !== 'memory'));
    expect(() => ColdPlay.validate({ ...r, criteria: short, total: 50 }, '2026-12-03-reader.json', '.')).toThrow();
    // Version 2 (9 December) keeps the fourteen, judged with caps; version 3 (24 December) the same fourteen with no
    // caps, after a run passed; no version beyond it is read.
    for (const version of ['2', '3']) {
      expect(() => ColdPlay.validate({ ...r, rubric: { id: 'reference-loop', version } },
        '2026-12-03-reader.json', '.')).not.toThrow();
    }
    expect(() => ColdPlay.validate({ ...r, rubric: { id: 'reference-loop', version: '4' } },
      '2026-12-03-reader.json', '.')).toThrow();
  });

  it('refuses to count one session as multiple independent rounds', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-cold-play-'));
    try {
      mkdirSync(join(root, ColdPlay.directory), { recursive: true });
      writeFileSync(join(root, 'transcript.txt'), 'A transcript');
      const a = { ...round('2026-11-25', 'same-session'), evidence: ['transcript.txt'] };
      const b = { ...round('2026-11-26', 'same-session'), evidence: ['transcript.txt'] };
      writeFileSync(join(root, ColdPlay.directory, '2026-11-25-reader.json'), JSON.stringify(a));
      writeFileSync(join(root, ColdPlay.directory, '2026-11-26-reader.json'), JSON.stringify(b));
      expect(() => ColdPlay.read(root)).toThrow('Duplicate cold-play session');
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});
