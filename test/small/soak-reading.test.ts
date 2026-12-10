import { describe, expect, it } from 'bun:test';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SoakReading } from '../../scripts/soak/reading';
import type { Life, SoakRun } from '../../scripts/soak/soak';
import { HealthPage, type HealthDoc } from '../../scripts/health/page';
import { HealthPageWriter } from '../../scripts/health/page-write';

// What the long-horizon runs say (OR-7364): each calling's longest life over the runs kept, the survival table, the
// lives of a run's jobs merged into one line of the history, and the health page's line beside its gates, not gated.
const life = (calling: string, days: number, end: Life['end'] = 'died', broken = 0): Life => ({ calling, seed: 's0',
  days, expeditions: Math.round(days), deepest: 1, coin: 10, level: 2, end, ...end === 'died' ? { cause: 'gnoll (attack)' }
    : {}, turns: 100, ms: 1000, curve: [], breaches: broken ? [{ kind: 'told', message: 'silent', turn: 7, trip: 1,
    command: 'wait' }] : [], broken, replay: `bun scripts/soak/soak.ts --callings ${calling} --seed s0` });
const run = (n: number, lives: Life[]): SoakRun => ({ at: `2026-12-0${n}T06:30:00Z`, sha: 'abc', run: String(n),
  cap: { days: 60, trips: 40, ms: 1 }, lives });

describe('the long-horizon soak, read', () => {
  const runs = [run(1, [life('warrior', 12), life('mage', 4)]), run(2, [life('warrior', 23, 'trips'), life('mage', 2, 'died', 1)])];
  it('reads each calling\'s longest life over the runs, longest first', () => {
    expect(SoakReading.longest(runs).map(l => [l.calling, l.days])).toEqual([['warrior', 23], ['mage', 4]]);
    expect(SoakReading.table(runs)).toContain('| warrior | 23 days | s0 | 23 | 2 | 1 |');
  });
  it('says one line for the health page, which reports it beside the gates, not gated', () => {
    const said = SoakReading.said(runs)!;
    expect(said).toBe('longest life: warrior 23 days (alive at the trip cap), mage 4 days (died); 4 lives over 2 runs, '
      + '1 with a broken invariant');
    expect(SoakReading.said([])).toBeUndefined();
    const doc: HealthDoc = { written: '2026-12-03T08:30:00Z', by: 'nightly', readings: {
      soak: { said, at: '2026-12-03T06:30:00Z', from: 'the soak', fresh: 2 },
      defects: { said: '0 P0 and 0 P1 open in the supported slice', at: '2026-12-03T08:00:00Z',
        from: 'the tree', fresh: 2 } } };
    expect(HealthPage.said(doc, new Date('2026-12-03T12:00:00Z'))).toContain('longest life: warrior 23 days (alive at the trip cap), mage 4 days (died)');
    expect(HealthPage.render(doc, new Date('2026-12-03T12:00:00Z')).at(-1)).toStartWith('Long lives: longest life: warrior');
  });
  it('names each breach with its turn and the line that plays the life again', () => {
    const lines = SoakReading.report(runs[1]!).join('\n');
    expect(lines).toContain('mage on s0, 1 breaches: `bun scripts/soak/soak.ts --callings mage --seed s0`');
    expect(lines).toContain('- turn 7 (expedition 1), wait: told: silent');
  });
  it('merges a run\'s jobs into one line of the history, and the health page\'s writer reads it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'soak-'));
    try {
      for (const l of runs[0]!.lives) {
        mkdirSync(join(dir, `soak-${l.calling}`));
        writeFileSync(join(dir, `soak-${l.calling}`, 'soak.json'), `${JSON.stringify(run(1, [l]))}\n`);
      }
      const history = join(dir, 'kept', 'history.jsonl');
      writeFileSync(join(dir, 'x.txt'), 'not a run');
      expect(SoakReading.main(['--merge', dir, '--history', history])).toBe(0);
      const kept = readFileSync(history, 'utf8').trim().split('\n');
      expect(kept).toHaveLength(1);
      expect((JSON.parse(kept[0]!) as SoakRun).lives.map(l => l.calling).sort()).toEqual(['mage', 'warrior']);
      expect(HealthPageWriter.soak(history).soak?.said).toStartWith('longest life: warrior 12 days (died), mage 4 days (died)');
      expect(HealthPageWriter.soak(join(dir, 'none.jsonl'))).toEqual({});
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
