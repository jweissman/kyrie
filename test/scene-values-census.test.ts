import { describe, expect, it } from 'bun:test';
import { SceneValuesCensus } from '../scripts/census/scene-values';
import { Ratchets } from '../scripts/ratchet-ledger';

// The corpus's scene declarations handed to the compiler as values, and those of the same kinds still written as
// Kyr (OR-8360, OR-8395: scripts/census/scene-values.ts): every folder of data/ with scene scripts lowered, an
// author's fenced Kyr apart. The count written as Kyr only falls, a fall written back (`--write`). About twelve
// seconds: CI's suite and the night's.
describe('the scene declarations written as Kyr, of the kinds handed over as values', () => {
  it('are no more than the count kept, and the count kept is no more than they are', () => {
    const kept = Ratchets.group('scene-values').fallbacks!, now = SceneValuesCensus.count();
    expect(now.folders).toBeGreaterThan(40);
    expect(now.fallbacks).toBeLessThanOrEqual(kept);
    expect(kept).toBeLessThanOrEqual(now.fallbacks);
  }, 60000);
});
