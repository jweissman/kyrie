import { describe, expect, it } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GoldenWalk } from './support/golden-walk';

// The golden walk's world made ahead and taken up (StartSnapshots, OR-2710): drawn and kept in one process, taken up
// in another, as a player's new process takes it; the first frame byte for byte the drawn start's, and the walk's
// every line answered the same, the game's digest after each the same. The mechanism on a small campaign, and a
// snapshot refused for other content or another ask: test/small/start-snapshots.
const walk = 'test/support/snapshot-walk.ts', lines = GoldenWalk.lines().length;
const run = (...args: string[]) => {
  const r = Bun.spawnSync(['bun', walk, String(lines), ...args], { stderr: 'inherit' });
  expect(r.exitCode).toBe(0);
  return JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as { took: boolean; said: string[] };
};

describe('the golden walk begun from a world made ahead', () => {
  it('tells the first frame and the next turns as the world drawn does', () => {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-snapshots-'));
    try {
      const drawn = run('--dir', dir, '--keep'), taken = run('--dir', dir);
      expect(drawn.took).toBe(false);
      expect(taken.took).toBe(true);
      expect(taken.said[0]).toBe(drawn.said[0]!);
      expect(taken.said).toEqual(drawn.said);
      expect(taken.said).toHaveLength(lines + 1);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 120000);
});
