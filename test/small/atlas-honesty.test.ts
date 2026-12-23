import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { AtlasHonesty } from '../../scripts/atlas-honesty';

// The Atlas's honesty census (OR-8299, scripts/atlas-honesty.ts): every Atlas mark a row carries over the golden walk
// and the cold plays' routes, with its witness, kept or not by pressing it; its breaches filed as defects, and their
// count held by a ratchet that only falls (ratchets.json: atlas-honesty.all). The walk itself is minutes long and runs
// at night, in parts (nightly.yml's honesty lane, OR-10748); this holds what it reads by and what it holds to.
describe('the Atlas\'s honesty census', () => {
  it('reads the golden walk and every cold play\'s route', () => {
    expect(AtlasHonesty.routes()).toEqual(['golden', 'cold-2', 'cold-3', 'cold-4', 'cold-5', 'cold-6', 'cold-7',
      'cold-8']);
  });
  it('holds its count of breaches to only fall, and a run of some routes to no more than all may have', () => {
    const kept = AtlasHonesty.kept();
    expect(kept).toBeDefined();
    expect(AtlasHonesty.hold('all', kept! + 1, false, true)).toBe(1);
    expect(AtlasHonesty.hold('all', kept!, false, true)).toBe(0);
    expect(AtlasHonesty.hold('golden', kept!, false, false)).toBe(0);
    expect(AtlasHonesty.hold('golden', kept! + 1, false, false)).toBe(1);
  });
  it('is read every night over every route, each in one part', () => {
    const lane = readFileSync('.github/workflows/nightly.yml', 'utf8').split('\n  honesty:\n')[1]!
      .split('\n  # The Kyr lint')[0]!;
    const parts = [.../routes: \[(.*)\]/.exec(lane)![1]!.matchAll(/"([^"]+)"/g)].flatMap(m => m[1]!.split(','));
    expect(parts.sort()).toEqual(AtlasHonesty.routes().sort());
    expect(lane).toContain('bun scripts/atlas-honesty.ts ${{ matrix.routes }} --led');
  });
});
