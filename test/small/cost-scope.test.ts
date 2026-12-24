import { describe, expect, it } from 'bun:test';
import { Costs } from '../../src/costs';
import { CostScope } from '../support/cost-scope';

// What a piece of work alone cost: its own notes, its awaits and timers among them, and none of what other work left
// running in the process did meanwhile (feat-told had been charged a world composed by the spec before it, in CI).
describe('a cost scope', () => {
  it('counts the work it ran, and nothing else running beside it', async () => {
    const before = Costs.mark();
    const elsewhere = Costs.timed('world', () => new Promise<void>(done => { setTimeout(done, 20); }));
    const { costs } = await CostScope.of(async () => {
      Costs.note('region', 2);
      await new Promise<void>(done => { setTimeout(done, 40); });
      Costs.time('creature', () => undefined);
    });
    await elsewhere;
    expect(Object.keys(costs).sort()).toEqual(['creature', 'region']);
    // The process's tally still has it all, and whatever else ran beside it.
    expect(Object.keys(Costs.since(before))).toEqual(expect.arrayContaining(['creature', 'region', 'world']));
  });
});
