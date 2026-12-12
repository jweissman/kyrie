import { describe, expect, it } from 'bun:test';
import { ReadsOracle } from '../src/campaign/reads-oracle';
import { ReadsCensus } from '../scripts/performance/reads-census';
import { ArrivalAttention } from '../src/presentation/arrival-attention';
import { Owed } from '../src/narrative/owed';
import { PlayerRevision } from '../src/presentation/player-revision';

// The warrior's golden walk with the full computation as the oracle (OR-1436, OR-1700): every rule passed over
// unsolved (asleep in a pass, nothing it is held on written since, the part it is held on failing still) is solved
// afresh, and every schema's grounding given without grounding it (kept, or shut) is grounded afresh, each apart from
// any reading under way; a difference throws, saying what the result was held on and what was written since. The
// fragment's (test/small/keyed-reads) is the same oracle on a tiny world on the kernel.
// And what a leg grounds of the acts on offer for its attention and its telling (OR-5412: the schemas each reason
// reads, AttentionReads; the topics that could pay, Owed), held to what the whole frame and the whole list on offer
// give: the attention's verdict and who is owed, at every leg and turn they are asked (their fragment is
// test/small/arrival-attention's matrix; the line they share, test/small/grounding-subset).
describe('the golden walk with the full computation as the oracle', () => {
  it('passes over no rule nor grounding that working it out afresh gives otherwise', async () => {
    ArrivalAttention.checking = true; Owed.checking = c => PlayerRevision.of(c).offered;
    try { await ReadsOracle.during(() => ReadsCensus.walk()); } finally {
      ArrivalAttention.checking = false; Owed.checking = undefined;
    }
    expect(ReadsOracle.checked.rules).toBeGreaterThan(200000);
    expect(ReadsOracle.checked.groundings).toBeGreaterThan(40000);
    expect([ArrivalAttention.checked.differ, Owed.checked.differ]).toEqual([[], []]);
    expect(ArrivalAttention.checked.asked).toBeGreaterThan(0);
    expect(Owed.checked.asked).toBeGreaterThan(0);
  }, 300000);
});
