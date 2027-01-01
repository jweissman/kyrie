import { describe, expect, it } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// A life begun into a country kept on disk (CountryCache's store, OR-7774) is the life drawn whole: the country made
// for one company (an elf ranger) in one process, and the golden walk's own life installed into a copy of it in
// another, its first frame and the walk's first lines answered as a cold start answers them, the game's digest (the
// world's key, its hour, each creature) the same after each. And it is the country taken up: far fewer installs, its
// kits not placed again and the country not drawn again.
const walk = 'test/support/country-walk.ts', lines = 30;
const run = (...args: string[]) => {
  const r = Bun.spawnSync(['bun', walk, String(lines), ...args], { stderr: 'inherit' });
  expect(r.exitCode).toBe(0);
  return JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as { installs: number; kits: number;
    drawn: number; said: string[]; projected: { missing: string[]; extra: string[]; same: boolean } };
};

describe('a life begun into a country kept', () => {
  it('is the same world, act by act, as one drawn whole', () => {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-countries-'));
    try {
      const cold = run(), other = run('--dir', dir, '--as', 'elf/ranger/Bera'), warm = run('--dir', dir);
      // Against the one drawn after the first: a first process in a tree whose compiled rules are not kept yet reads
      // some of the country's modules again for their heads, and counts those readings with the installs (39 to 34).
      expect([other.installs <= cold.installs, other.drawn, other.kits > 0]).toEqual([true, 1, true]);
      expect(warm.installs).toBeLessThan(other.installs / 2);
      // Its kits placed as they were for the life before, read back from beside the country (RegionHeld, OR-7850).
      expect([cold.kits > 0, warm.kits]).toEqual([true, 0]);
      // And its drawing, read back from beside it (WorldDrawings, OR-7850): the country not drawn again.
      expect([cold.drawn, warm.drawn]).toEqual([1, 0]);
      expect(warm.said[0]).toBe(cold.said[0]!);
      expect(warm.said).toEqual(cold.said);
      expect(warm.said).toHaveLength(lines + 1);
      // Its creatures' facts as every actor projected afresh would make them, at the first frame of each life: the
      // country's projection kept or not (OR-8417, the oracle a narrower re-reading had failed by 3,100 facts).
      const none = { missing: [], extra: [], same: true };
      for (const life of [cold, other, warm]) { expect(life.projected).toEqual(none); }
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 120000);
});
