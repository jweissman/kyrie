import { describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EngineAhead, type AheadIndex } from '../web/engine/engine-ahead';

// The page's New Game from a world made ahead (EngineAhead, OR-2711): a seed of the site's pool made as the site's
// build makes it (scripts/site-snapshots.ts), then Set out now through the page's engine host, once drawing its world
// and once taking it up, each in a process of its own; the frame Set out now tells and the next acts' frames the same,
// byte for byte but for their timing. The mechanism, whatever the world: test/small/start-snapshots.
const seed = 'pufopude';
const walk = (...args: string[]) => {
  const r = Bun.spawnSync(['bun', 'test/support/ahead-walk.ts', seed, ...args], { stderr: 'inherit' });
  expect(r.exitCode).toBe(0);
  return JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as { took: boolean; ms: number; frames: string[] };
};

describe('the page\'s Set out now on a world made ahead', () => {
  it('tells the frames the world drawn tells, without drawing it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-ahead-'));
    try {
      const made = Bun.spawnSync(['bun', 'scripts/site-snapshots.ts', dir, '--seeds', seed], { stderr: 'inherit' });
      expect(made.exitCode).toBe(0);
      const index = JSON.parse(readFileSync(join(dir, `${EngineAhead.indexKey}.json`), 'utf8')) as AheadIndex;
      expect(Object.keys(index.seeds)).toEqual([seed]);
      const drawn = walk(), taken = walk('--dir', dir);
      expect([drawn.took, taken.took]).toEqual([false, true]);
      expect(taken.frames.length).toBeGreaterThan(3);
      expect(taken.frames).toEqual(drawn.frames);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 180000);
});
