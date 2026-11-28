import { describe, expect, it } from 'bun:test';
import { ReadsOracle } from '../src/campaign/reads-oracle';
import { ReadsCensus } from '../scripts/performance/reads-census';

// The warrior's golden walk with the full computation as the oracle (OR-1436, OR-1700): every rule passed over
// unsolved (asleep in a pass, nothing it is held on written since, the part it is held on failing still) is solved
// afresh, and every schema's grounding given without grounding it (kept, or shut) is grounded afresh, each apart from
// any reading under way; a difference throws, saying what the result was held on and what was written since. The
// fragment's (test/small/keyed-reads) is the same oracle on a tiny world on the kernel.
describe('the golden walk with the full computation as the oracle', () => {
  it('passes over no rule nor grounding that working it out afresh gives otherwise', async () => {
    await ReadsOracle.during(() => ReadsCensus.walk());
    expect(ReadsOracle.checked.rules).toBeGreaterThan(200000);
    expect(ReadsOracle.checked.groundings).toBeGreaterThan(40000);
  }, 300000);
});
