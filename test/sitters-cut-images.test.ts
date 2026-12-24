import { describe, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';

// Each sitter of the talk page is cut out of the black they were painted on, to stand in the place they are met in
// (OR-8556): a copy for every sitting, its field let through and the sitter's own black kept, and no hard step in it
// where the paint is dark (the owner, 28 December: "jagged/gross doesn't meet the aesthetic bar"). It reads the copies'
// bytes through Pillow, so it is the images lane's. Where it fails for a new sitting: `python3 scripts/sitters-cut.py`,
// then look at the copy over something light.
describe.skipIf(!process.env.KYRIE_IMAGES)('the talk page\'s sitters, cut out', () => {
  it('has a copy of every sitting, whole, its field clear and its dark edges soft', () => {
    const run = spawnSync('python3', ['scripts/sitters-cut.py', '--check'], { encoding: 'utf8' });
    expect([run.stdout.trim(), run.stderr.trim(), run.status]).toEqual(['Every sitter cut', '', 0]);
  }, 60_000);
});
