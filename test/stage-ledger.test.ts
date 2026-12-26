import { afterAll, afterEach, describe, expect, it, spyOn } from 'bun:test';
import { Costs } from '../src/costs';
import type { Opening } from '../scripts/performance/openings';
import { OpeningsTable, type Runs } from '../scripts/performance/openings-table';
import { StageLedger } from '../scripts/performance/stage-ledger';

// An opening's parts add up to the whole, whatever stage lies within another (OR-11899): read on a clock of the spec's
// own, each stage noted as it ends, as Costs notes it.
describe('work laid out by its stages', () => {
  let now = 0;
  const clock = spyOn(performance, 'now').mockImplementation(() => now);
  afterEach(() => { now = 0; });
  afterAll(() => { clock.mockRestore(); });
  const parts = [{ name: 'held', stages: ['taken up'] as const }, { name: 'sources', stages: ['parse', 'bind'] as const },
    { name: 'installed', stages: ['install'] as const }];
  const passes = (ms: number) => { now += ms; };
  const during = (stage: Parameters<typeof Costs.time>[0], work: () => void) => { Costs.time(stage, work); };

  it('counts a moment once, though a stage holds another', async () => {
    const ledger = await StageLedger.of(async () => {
      passes(5);
      during('install', () => { passes(10); during('parse', () => { passes(20); }); passes(3); });
      during('install', () => { passes(7); });
      await Promise.resolve();
      passes(2);
    });
    expect(ledger.by(parts)).toEqual({ held: 0, sources: 20, installed: 20, unmarked: 7 });
    expect(ledger.whole).toBe(47);
  });
  it('gives a moment to the first part asked that is under way, the outer stage where that is the one', async () => {
    const ledger = await StageLedger.of(() => {
      during('taken up', () => { passes(1); during('install', () => { passes(4); during('bind', () => { passes(2); }); }); });
      during('install', () => { passes(8); });
      return Promise.resolve();
    });
    expect(ledger.by(parts)).toEqual({ held: 7, sources: 0, installed: 8, unmarked: 0 });
  });
  it('hears nothing once the work is done, and hands back whoever heard before', async () => {
    const heard: string[] = [];
    Costs.heard = stage => { heard.push(stage); };
    try {
      const ledger = await StageLedger.of(() => { during('bind', () => { passes(3); }); return Promise.resolve(); });
      during('install', () => { passes(9); });
      expect([ledger.by(parts).sources, ledger.by(parts).installed, heard]).toEqual([3, 0, ['install']]);
    } finally { Costs.heard = undefined; }
  });
  it('says of three runs the median and the spread, and which parts are asked for again', () => {
    const opening = (installed: number, kept: number): Opening => ({ stages: { unmarked: 1, project: installed / 4,
      install: installed * 3 / 4, 'room kept': kept }, whole: installed + kept + 1, heap: 10, load: 1 });
    const runs: Runs = { s0: [900, 1000, 1400].map(ms => ({ fresh: opening(ms, 300), second: opening(200, ms / 10),
      again: opening(0, 2), page: opening(ms, 0), pressed: opening(500, 0) })) };
    const said = OpeningsTable.seed('s0', runs.s0!);
    expect(said).toContain('| installed | 1000 (900–1400) | 200 (200–200) | 0 (0–0) | 1000 (900–1400) | 500 (500–500) |');
    expect(said).toContain('- From the start to the first act answered, pressed at once: 1502 (1402–1902).');
    expect(said).toContain('- In the second room again: installed 200, room kept 100.');
    expect(said).toContain('- After the process begins again: nothing.');
    expect(said.find(l => l.startsWith('- Largest')))
      .toStartWith('- Largest: fresh, installed 1000 (install 750, project 250); second, installed 200 (install 150, project 50);');
  });
});
