import { describe, expect, it } from 'bun:test';
import { Ratchets } from '../../scripts/ratchet-ledger';
import kept from '../../ratchets.json';

// A spec file with no time kept (test/timings.json) is in the push lane whatever it costs (scripts/test-lane.ts), and
// falls to whichever shard: by 3 December 744 had none, 87 of them over the push lane's ten seconds (one at nearly
// seven minutes), and the push lane had grown to 85 CI-minutes against its 20 kept (OR-7494). Their times are kept from
// a run (`bun scripts/timings-from-ci.ts <run id>`) before they pass this many.
describe('the spec files with no time kept', () => {
  it('stay within the kept ceiling outside test/small and the packages', () => {
    expect(Ratchets.untimed()).toBeLessThanOrEqual(kept['untimed-specs'].value);
  });
});
