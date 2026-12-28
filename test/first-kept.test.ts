import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteSnapshots } from '../scripts/site-snapshots';
import { StartSnapshotFiles } from '../src/cli/start-snapshot-files';
import { FirstKept, type AheadIndex } from '../web/engine/first-kept';

// The first frame of a world made ahead, told once as the site is built and drawn by the page before its engine has
// begun (FirstKept, OR-10400), over the site's whole pool, made as the site's build makes it: for every seed, with its
// opening told apart and without, the frame kept is the one the page's engine host tells for the same start, byte for
// byte but for its timing, in a process of its own as the page's worker is (test/support/first-walk). And the first
// press on that frame, asked of the engine behind its start, is answered as the same press after it is.
interface Walked { said: string; under: string; pressed: string; held: string; order: string[] }
describe('the first frame kept beside a world made ahead', () => {
  let dir = '', index: AheadIndex;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'kyrie-first-'));
    const built = Bun.spawnSync(['bun', 'scripts/site-snapshots.ts', dir], { stderr: 'inherit' });
    expect(built.exitCode).toBe(0);
    index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as AheadIndex;
  }, 400000);
  afterAll(() => { rmSync(dir, { recursive: true, force: true }); });
  it('is kept for every seed of the pool', () => {
    expect(Object.keys(index.seeds)).toEqual(SiteSnapshots.seeds());
    expect(Object.values(index.seeds).every(s => s.first?.apart && s.first.plain)).toBe(true);
  });
  it.each(SiteSnapshots.seeds().flatMap(s => [[s, true], [s, false]] as [string, boolean][]))(
    'is the engine\'s own first frame: %s, its opening apart %p', async (seed, apart) => {
      const store = StartSnapshotFiles.plain(dir, StartSnapshotFiles.hash(process.cwd()));
      const kept = await FirstKept.read({ seed, apart }, store, index);
      const r = Bun.spawnSync(['bun', 'test/support/first-walk.ts', dir, seed, ...apart ? ['--apart'] : []],
        { stderr: 'inherit' });
      expect(r.exitCode).toBe(0);
      const own = JSON.parse(r.stdout.toString().trim().split('\n').at(-1)!) as Walked;
      expect(FirstKept.said(kept!.frame)).toBe(own.said);
      // And the one it tells asked behind the frame kept, the life's own page never made (OR-13225).
      expect(own.under).toBe(own.said);
      expect(own.held).toBe(own.pressed);
      expect(own.order.slice(0, 2)).toEqual(['world', 'set-out']);
      expect(own.order).toHaveLength(3);
    }, 120000);
});
