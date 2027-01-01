import { describe, expect, it } from 'bun:test';
import { SmallLane } from '../../scripts/small-lane';
import { TestFor } from '../../scripts/test-for';
import kept from '../../ratchets.json';

// test:small's budget (DR-412): a change's check on this machine costs the same however many specs there are, and CI
// runs every one.
describe('the small suite within a budget', () => {
  const specs = ['a-one', 'b-two', 'mill-round', 'mill-water', 'new'].map(name => `test/small/${name}.test.ts`);
  const [a, b, round, water, fresh] = specs as [string, string, string, string, string];
  const warm = { [a]: 100, [b]: 5000, [round]: 300, [water]: 200 };
  it('runs the cheapest until the budget is spent, and says which are left', () => {
    const { run, left } = SmallLane.choose(specs, warm, new Set(), 600);
    expect(run).toEqual([a, round, water, fresh]);
    expect(left).toEqual([b]);
  });
  it('runs a spec changed since main, and one not yet measured, whatever they cost', () => {
    expect(SmallLane.choose(specs, warm, new Set([b]), 0).run).toEqual([b, fresh]);
  });
  it('takes what is run whatever it costs out of the same budget, and leaves the cheapest half of it', () => {
    expect(SmallLane.choose(specs, warm, new Set([b]), 700).run).toEqual([a, b, water, fresh]);
    expect(SmallLane.choose(specs, warm, new Set([a, water]), 700).run).toEqual([a, round, water, fresh]);
  });
  it('names as run each time only specs there are, for less than two seconds of the ledger', () => {
    const all = new Set(SmallLane.specs()), warm = TestFor.warm();
    expect(SmallLane.watchers.filter(s => !all.has(s))).toEqual([]);
    expect(SmallLane.watchers.reduce((n, s) => n + warm[s]!, 0)).toBeLessThan(2000);
  });
  it('keeps a family in one process, and gives every spec to one', () => {
    const shares = SmallLane.dealt(specs, warm, 3), all = SmallLane.specs();
    expect(shares.find(x => x.includes(round))).toContain(water);
    for (const [n, of] of [[1, specs], [2, all], [3, all]] as const) {
      expect(SmallLane.dealt(of, TestFor.warm(), n).flat().sort()).toEqual([...of].sort());
    }
  });
  it('takes a report over the time kept before, at the pace the ledger was kept at, and lets go of a spec gone', () => {
    // A runner half as fast, on which one spec has grown dearer and one is new.
    const read = { [a]: 0.2, [b]: 10, [round]: 0.6, [water]: 0.9, [fresh]: 0.4 };
    const xml = Object.entries(read).map(([f, t]) => `<testsuite name="${f}" file="${f}" time="${t}"></testsuite>`);
    expect(SmallLane.kept({ ...warm, 'test/small/gone.test.ts': 9 }, xml, specs))
      .toEqual({ ...warm, [water]: 450, [fresh]: 200 });
    expect(SmallLane.kept({}, xml, specs)[a]).toBe(200);
  });
  it('times a new spec after thirty of those timed, of all its costs, none too quick to tell a pace by', () => {
    const many = Array.from({ length: 95 }, (_, i) => `test/small/n${i}.test.ts`);
    const costs = Object.fromEntries(many.map((s, i) => [s, i < 5 ? 40 : 100 + i * 10]));
    const beside = SmallLane.among([...many, fresh], costs), dear = beside.map(s => costs[s]!);
    expect([beside.length, Math.min(...dear) >= 100, Math.max(...dear) > 1000]).toEqual([30, true, true]);
    expect(beside).not.toContain(fresh);
  });
});
describe('the ledger the budget is spent by', () => {
  // A small spec comes with its time, as any other does (59 had come without, 49 s of them, and the ledger had no room
  // left for them: OR-13306). A spec with no time runs each time, so that many would undo the budget; one gone would
  // hold the whole of them higher than it is. All of them again, from CI's reports: gh run download <run>
  // -p 'junit-small-*' -D <dir>, then bun scripts/small-lane.ts --keep=<dir>.
  it('has a time for every small spec, and for none gone', () => {
    const now = TestFor.warm(), all = new Set(SmallLane.specs());
    const untimed = [...all].filter(spec => now[spec] === undefined), gone = Object.keys(now).filter(s => !all.has(s));
    expect({ timedBy: 'bun scripts/small-lane.ts --time', untimed, gone })
      .toEqual({ timedBy: 'bun scripts/small-lane.ts --time', untimed: [], gone: [] });
  });
  it('holds the whole of them to its ratchet, which only falls', () => {
    expect(SmallLane.whole()).toBeLessThanOrEqual(kept['small.whole'].value);
  });
  it('is lowered by a landing to the sum and two seconds over, and never raised (OR-14223)', () => {
    expect([500, 510, 511, 512, 513].map(whole => SmallLane.held(512, whole))).toEqual([502, 512, 512, 512, 513]);
  });
});
