import { describe, expect, it, spyOn } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { Costs } from '../src/costs';
import { ParseCache, KeptParses, ModuleParser } from 'kyr-lang';
import { WorldGrid } from '../src/world/world-grid';

// A new world started warm (AX-04: what a player gets; OR-144's Set out now): in a process that has started one
// already, a world of a seed never drawn, its Kyr written new, through its first screen and what it tells. The
// engine's start (layer A: drawing, composing, installing) and the first screen (layer B) apart; the parse of the
// new Kyr among the stages, said. 21 November: A 5.4-5.8 s and B 0.4 s here once a new world has been parsed before
// in the process (5.8-6.3 s before declarations were kept, DeclarationParses), parse 1.0 s of it; the budget is
// what a CI runner takes, with room, until AX-04's three seconds are reached.
// The worlds are the same two each time: nothing is kept from one process to the next, so that a seed this one has not
// drawn is new to it. Drawn by the clock until 30 December, the count of new texts fell anywhere from 69 to 80 by the
// world alone, and the night was red at 80 with nothing changed. How much is parsed is held beside how many: some
// seventy small texts of 32 to 50 KB in all, where the fifty-odd of November were 1.5 MB.
class Warm {
  static readonly budget = process.env.CI ? { a: 16000, b: 2500 } : { a: 10000, b: 1500 };
  static readonly party = [{ name: 'Mira', raceId: 'human', classId: 'warrior' }];
  static async start(seed: string) {
    const mark = Costs.mark(), began = performance.now();
    const s = await DrawnWorld.start(seed, { origin: 'debt', party: Warm.party } as never, NodeBundleSource.shared);
    const a = performance.now() - began, shown = performance.now();
    Narrator.leaf(s.campaign, ScreenModel.build(s.campaign));
    const tally = Costs.since(mark);
    return { a: Math.round(a), b: Math.round(performance.now() - shown), parse: Math.round(tally.parse?.ms ?? 0),
      texts: tally.parse?.n ?? 0 };
  }
}

describe('a new world, warm', () => {
  it('starts within its budget, its new Kyr parsed among the stages', async () => {
    const tag = 'warm';
    await Warm.start('a1');
    // The second new world of the first's country's terrain, so that what is new in it is its own drawing, not the
    // first town of an archetype (the woods', the coast's, the marsh's) the process has not yet written once.
    const x = `${tag}-x`, terrain = WorldGrid.land(x, [0, 0]).terrain;
    const y = Array.from({ length: 64 }, (_, k) => `${tag}-y${k}`).find(s => WorldGrid.land(s, [0, 0]).terrain === terrain)!;
    console.log(`  warm start seeds ${x} and ${y} on ${terrain}`);
    await Warm.start(x);
    const contexts = new Map<string, Parameters<typeof ModuleParser.chunkedWithin>[0]>(), get = ParseCache.get;
    const looked = spyOn(ParseCache, 'get').mockImplementation((context, key, size) => {
      const found = get.call(ParseCache, context, key, size);
      if (!found) { contexts.set(key, context.fork()); }
      return found;
    });
    // A key is its text's hash (OR-1742): each text and what was declared for it read where its key is made.
    const keyed = new Map<string, { text: string; declared: Parameters<typeof ModuleParser.chunkedWithin>[2] }>();
    const key = KeptParses.key.bind(KeptParses);
    const keying = spyOn(KeptParses, 'key').mockImplementation((context, text, declared = []) => {
      const k = key(context, text, declared); keyed.set(k, { text, declared: 'declared' in declared ? declared.declared : declared }); return k;
    });
    const kept = spyOn(ParseCache, 'set');
    const run = await Warm.start(y);
    const texts = kept.mock.calls.map(([, k]) => {
      const context = contexts.get(k), read = keyed.get(k);
      if (!context || !read) { throw new Error('No context captured for a new parse'); }
      return { context, ...read };
    });
    kept.mockRestore();
    keying.mockRestore();
    looked.mockRestore();
    const size = Math.round(texts.reduce((n, { text }) => n + text.length, 0) / 1024);
    console.log(`  a new world, warm: A ${run.a} ms, B ${run.b} ms, parse ${run.parse} ms of ${run.texts} new texts, ${size} KB`);
    expect(run.texts).toBeGreaterThan(10);
    expect(run.texts).toBeLessThan(80);
    expect(size).toBeLessThan(64);
    expect(run.a).toBeLessThan(Warm.budget.a);
    expect(run.b).toBeLessThan(Warm.budget.b);
    // Its new texts, each parsed a declaration at a time where it splits so, are what their whole parse makes.
    const differ = texts.filter(({ context, text, declared }) => {
      const split = ModuleParser.chunkedWithin(context.fork(), text, declared);
      if (!split) { return false; }
      const whole = ModuleParser.wholeWithin(context.fork(), text, declared);
      return JSON.stringify(split) !== JSON.stringify(whole);
    });
    expect(differ.length).toBe(0);
    const splitCount = texts.filter(({ context, text, declared }) =>
      ModuleParser.chunkedWithin(context.fork(), text, declared)).length;
    expect(splitCount).toBeGreaterThan(texts.length / 2);
  }, 240000);
});
