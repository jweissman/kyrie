import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Costs } from '../../src/costs';
import { SteadyReckoning } from '../../scripts/quality/steady-reckoning';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: [], ...options });

// What a tiny world costs to start, as it crosses the engine's boundaries (see Costs; the owner, 14 November: a small
// test should fail, or conspicuously report, if its dependencies drag in full Westernesse). It installs its own module
// and the canon on the shared rules, generates its one member, and draws no country and composes no world. Its
// shared rules and the canon are what it still pays for: a world of one rule has no smaller start yet.
describe('a tiny world', () => {
  it('starts without drawing a country or composing a world, and installs only its own module and the canon', async () => {
    const t = await start('Place costyard "the cost-yard" is room at 0, 0 outdoors. Company party "You" of 1 at costyard.');
    expect([t.costs.region, t.costs.world]).toEqual([undefined, undefined]);
    // (In a lane shared with other specs either may already be installed: what it never installs is anything else.)
    expect((t.costs.install?.ids ?? []).filter(id => !['canon', 't'].includes(id))).toEqual([]);
    expect(t.costs.creature?.n).toBe(1);
    // (What it reads in bytes is the process's to say, not the world's: in a lane shared with other specs, the kinds
    // they installed key the same texts afresh. scripts/load-costs.ts measures it alone: about 160 KB.)
    console.log(`  a tiny world: ${Costs.said(t.costs)}`);
  });
});

// And how long it takes (OR-7494; the owner, 4 December: "the headless campaign in millis"): a tiny world begun on the
// kernel, once the process has begun one (its code imported, the kernel parsed and kept), about 25 ms on the owner's
// machine (4 December) and 24 to 48 on CI's (on the whole of the shared rules about 60 ms: scripts/load-costs.ts). The
// first start of a process (its imports and the parse store read, about half a second) is scripts/load-costs.ts's to
// measure. Held against a fixed piece of work done between the starts (SteadyReckoning, about 22 ms on a runner), not
// against the clock: a runner slowed by its neighbours had read 112 ms for the same code (main's night of 28 December),
// the fastest of five. The bound is the hundred milliseconds it had been, over that work.
describe('a tiny world, again in a process', () => {
  const yard = 'Place timeyard "the time-yard" is room at 0, 0 outdoors. Company party "You" of 1 at timeyard.';
  // The fastest of five of each, taken turn about, so that what slows the one slows the other.
  const timed = async (f: () => unknown) => {
    const began = performance.now();
    await f();
    return performance.now() - began;
  };
  it('starts on the kernel in milliseconds', async () => {
    const work = () => SteadyReckoning.worked(), starts: number[] = [], works: number[] = [];
    await start(yard); work();
    for (let i = 0; i < 5; i++) { starts.push(await timed(() => start(yard))); works.push(await timed(work)); }
    const ms = Math.min(...starts), steady = Math.min(...works);
    console.log(`  a tiny world on the kernel, again: ${ms.toFixed(1)} ms, over ${steady.toFixed(1)} ms of fixed work`);
    expect(ms / steady).toBeLessThan(4.5);
  });
});
