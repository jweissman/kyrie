import { describe, expect, it } from 'bun:test';
import { ReadsCensus } from '../scripts/performance/reads-census';

// The work the world's rules and the kept groundings do over the warrior's golden walk (scripts/performance/
// reads-census.ts), held as it falls (OR-1436, OR-1700): the rules solved (past their idle check), the rules that held
// (the same, whatever is passed over: what fires is the world's), and the schemas' groundings asked again. Written
// back here as each falls.
// 28 November, on one vocabulary of keyed reads (KeyedReads; ReadDependents, LineReads): rules solved 15,445 -> 5,575,
// held 600; groundings asked again 4,443 -> 3,401, of which giving nothing 3,900 -> 2,883. Read again on main after
// batch5 (the Atlas grounds): 3,403 and 2,885, the builder's base having been older.
const kept = { rules: 5575, held: 600, groundings: 3403, nothing: 2885 };
describe('the rules and groundings asked again over the golden walk', () => {
  it('ask again no more than they did, and the same rules hold', async () => {
    ReadsCensus.install();
    await ReadsCensus.walk();
    const now = ReadsCensus.counts();
    expect(now.held).toBe(kept.held);
    expect(now.rules).toBeLessThanOrEqual(kept.rules);
    expect(now.groundings).toBeLessThanOrEqual(kept.groundings);
    expect(now.nothing).toBeLessThanOrEqual(kept.nothing);
  }, 300000);
});
