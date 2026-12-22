import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { StockOpenings } from '../src/world/stock-openings';
import { Scenarios } from '../web/scenarios';
import { EngineAhead } from '../web/engine/engine-ahead';
import type { AheadIndex } from '../web/engine/first-kept';

// The page's New Game from a world made ahead (EngineAhead, OR-2711): a seed of the site's pool made as the site's
// build makes it (scripts/site-snapshots.ts), then Set out now through the page's engine host, once drawing its world
// and once taking it up, each in a process of its own; the frame Set out now tells and the next acts' frames the same,
// byte for byte but for their timing. The mechanism, whatever the world: test/small/start-snapshots. And a life made at
// creation for the seed (no start kept for it), which comes into the seed's country kept beside its start (OR-7850),
// not a country drawn and composed again: its first frame the same either way.
const seed = 'pufopude';
const walk = (...args: string[]) => {
  const r = Bun.spawnSync(['bun', 'test/support/ahead-walk.ts', seed, ...args], { stderr: 'inherit' });
  expect(r.exitCode).toBe(0);
  return JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as { took: boolean; ms: number; frames: string[] };
};

const made = (dir?: string) => {
  const r = Bun.spawnSync(['bun', 'test/support/ahead-walk.ts', seed, '--made', ...dir ? ['--dir', dir] : []],
    { stderr: 'inherit' });
  expect(r.exitCode).toBe(0);
  return JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as { kept: boolean; ms: number; frame: string };
};
describe('the page\'s Set out now on a world made ahead', () => {
  let dir = '';
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'kyrie-ahead-'));
    const built = Bun.spawnSync(['bun', 'scripts/site-snapshots.ts', dir, '--seeds', seed], { stderr: 'inherit' });
    expect(built.exitCode).toBe(0);
  }, 120000);
  afterAll(() => { rmSync(dir, { recursive: true, force: true }); });
  it('keeps the opening lines from the exact script of the prepared country', async () => {
    const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as AheadIndex;
    const id = StockOpenings.chosen(seed)!;
    const told = StockOpenings.told(await StockOpenings.load(Scenarios.source(), id));
    if (!told) { throw new Error('Expected a prepared opening'); }
    expect(told.beats.length).toBeGreaterThan(0);
    expect(index.seeds[seed]?.opening).toEqual({ id, told });
  });
  it('tells the frames the world drawn tells, without drawing it', () => {
    const index = JSON.parse(readFileSync(join(dir, `${EngineAhead.indexKey}.json`), 'utf8')) as AheadIndex;
    expect(Object.keys(index.seeds)).toEqual([seed]);
    expect(index.seeds[seed]!.countries?.some(k => k.includes('-country-'))).toBe(true);
    const drawn = walk(), taken = walk('--dir', dir);
    expect([drawn.took, taken.took]).toEqual([false, true]);
    expect(taken.frames.length).toBeGreaterThan(3);
    expect(taken.frames).toEqual(drawn.frames);
  }, 180000);
  it('brings a life made at creation into the seed\'s country kept, its first frame the same', () => {
    const drawn = made(), kept = made(dir);
    expect([drawn.kept, kept.kept]).toEqual([false, true]);
    expect(kept.frame).toEqual(drawn.frame);
  }, 120000);
});
