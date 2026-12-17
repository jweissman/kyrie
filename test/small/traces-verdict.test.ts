import { describe, expect, it } from 'bun:test';
import { Traces } from '../../src/cli/traces';

// A kept trace re-pinned only where play comes where it came (OR-9561): the landing gate re-pins a trace whose
// checksums both sides of a rebase moved (scripts/landing/traces-repin.sh), and stops, saying where, when play goes
// elsewhere. The checksums are the world's; the trace guards where play goes.
const kept = { at: 'region__s1_shrine', watch: 1, told: 'From the top of the tower you see the roofs.' };
describe('a kept trace played again', () => {
  it('is re-pinned where it comes to the same place, watch and words', () => {
    expect(Traces.verdict(kept, { ...kept })).toEqual({ same: true, said: 're-pinned; it comes where it came' });
  });
  it('is not re-pinned where play goes elsewhere, and says each thing that differs', () => {
    const v = Traces.verdict(kept, { ...kept, watch: 2, told: 'You stand at the foot of the tower.' });
    expect(v.same).toBe(false);
    expect(v.said).toContain('watch: kept 1, comes 2');
    expect(v.said).toContain('told: kept "From the top of the tower you see the roofs.", comes "You stand at the foot');
    expect(v.said).not.toContain('at: kept');
  });
});
