import { afterAll, afterEach, beforeAll, describe, expect, it } from 'bun:test';
import { CampaignGrounding } from '../src/campaign/campaign-grounding';
import { CampaignTick } from '../src/campaign/campaign-tick';
import { QuietWatches } from '../src/campaign/quiet-watches';
import { FreshSeeds } from '../src/world/fresh-seeds';
import { AutoplayRun } from '../src/autoplay/run';
import type { WatchHost } from '../src/campaign/watch-loop';

// The engine's oracles over seeded worlds that the automated player plays: two (a1, b2) by an expedition's temper and
// two of the reference game's by the gold (s0, and a new life's fresh seed). Each is played once as the game plays it,
// and once for each old way it is held to (OR-13824: test/one-action and test/rule-wakeups had played them again).
// Played each week and by no night (test/lanes.json). Each night the watches and the rules are held so on the golden
// walk (test/rule-wakes-watches) and the rules on four adventures' walks (test/rule-wakeups), and an act asked for on
// the golden walk (test/census-walks).
// - A watch on a route computes only what something written since could change (OR-721: QuietWatches): with every watch
//   computed whole (QuietWatches.afresh), after every act's watches (every leg of every journey among them) the world
//   holds the same facts and measures, every creature's record is the same and so is the campaign's own state; and
//   every stop and every step the automated player takes is the same. With the warrior's golden walk, 67 legs in all;
//   that walk is held in test/rule-wakes-watches, on the play of it the rules' checks read too (OR-9510).
// - The world's rules as an act wakes them (AX-10): with every rule asked and solved afresh in every pass
//   (CampaignTick.afresh), on a1 and b2, the same steps are taken and the same rules fire, with the same changes.
// - An act is checked by its own schema alone, not by every action of the world grounded (OR-725): each action asked
//   for is also looked for among all the world offers, and the two agree, accepted or refused (test/census-walks holds
//   the golden walk).
type Mode = 'kept' | 'watches whole' | 'rules afresh';
interface Played { lines: string[]; acts: string[]; fired: string[] }
interface Run { seed: string; policy: 'expedition' | 'gold'; kept: Played; whole: Played; fresh?: Played }
const off = () => {
  QuietWatches.afresh = false; QuietWatches.witness = undefined;
  CampaignTick.afresh = false; CampaignTick.witness = undefined; CampaignGrounding.checking = false;
};
class Seeded {
  static async played(seed: string, policy: Run['policy'], mode: Mode): Promise<Played> {
    const acts: string[] = [], fired: string[] = [];
    QuietWatches.afresh = mode === 'watches whole'; CampaignTick.afresh = mode === 'rules afresh';
    CampaignGrounding.checking = mode === 'kept';
    if (mode !== 'rules afresh') { QuietWatches.witness = host => { acts.push(this.record(host)); }; }
    CampaignTick.witness = (rule, changes) => { fired.push(`${rule}: ${changes.join(' ')}`); };
    try {
      const r = await AutoplayRun.run({ seed, origin: 'wanderer', policy, steps: 30,
        protagonist: { name: 'Wenna', raceId: 'dwarf', classId: 'cleric' } });
      const steps = r.steps.map(s => JSON.stringify(s));
      return { lines: [String(r.failure?.message), ...steps, JSON.stringify(r.metrics.watches)], acts, fired };
    } finally { off(); }
  }
  static record(host: WatchHost): string {
    const { relations, measures } = host.world.view, { creatures, current } = host.tickState;
    const facts = relations.map(f => `${f.name}(${f.args.join(',')})`).sort().join(' ');
    const values = measures.map(m => `${m.call.name}(${m.call.args.join(',')})=${m.value}`).sort().join(' ');
    const kept = JSON.stringify({ creatures: creatures.snapshot, current: { ...current, world: undefined } });
    return `${current.elapsed} ${Bun.hash(facts)} ${Bun.hash(values)} ${Bun.hash(kept)}`;
  }
}
const same = (kept: readonly string[], was: readonly string[]) => {
  for (const [i, one] of kept.entries()) { expect({ i, one }).toEqual({ i, one: was[i]! }); }
  expect(kept.length).toBe(was.length);
};
const runs: Run[] = [];
beforeAll(async () => {
  CampaignGrounding.checked.asked = 0; CampaignGrounding.checked.differ.length = 0;
  // An expedition's temper over a1 and b2 (6 and 18 legs of journeys); the gold followed in the reference game's
  // (7, 19). (From quiet1: quiet0's life ends alone at the gatehouse's stair-head snare, 28 December, where a
  // companion had gone on without her.)
  let n = 1;
  const quiet = FreshSeeds.seed(() => `quiet${n++}`);
  for (const [seed, policy] of [['a1', 'expedition'], ['b2', 'expedition'], ['s0', 'gold'], [quiet, 'gold']] as const) {
    const whole = await Seeded.played(seed, policy, 'watches whole'), kept = await Seeded.played(seed, policy, 'kept');
    runs.push({ seed, policy, whole, kept,
      ...policy === 'expedition' ? { fresh: await Seeded.played(seed, policy, 'rules afresh') } : {} });
  }
}, 600000);
afterAll(() => { runs.length = 0; });
describe('a quiet watch, passed over where nothing it reads was written', () => {
  afterEach(off);
  it('leaves it so over seeded worlds and the reference game\'s, played by the automated player', () => {
    for (const { seed, kept, whole } of runs) {
      same(kept.acts, whole.acts); same(kept.lines, whole.lines);
      expect([seed, kept.acts.length > 20]).toEqual([seed, true]);
    }
  });
});
describe('the world\'s rules, woken by what an act wrote', () => {
  it('fire as a fresh pass fires them over seeded worlds played by the automated player', () => {
    const held = runs.filter(r => r.fresh);
    expect(held.map(r => r.seed)).toEqual(['a1', 'b2']);
    for (const { kept, fresh } of held) {
      same(kept.lines, fresh!.lines); same(kept.fired, fresh!.fired);
      expect(kept.fired.length).toBeGreaterThan(30);
    }
  });
});
describe('an act asked for', () => {
  it('is accepted or refused as the whole list of what is offered would have it', () => {
    expect(CampaignGrounding.checked.differ).toEqual([]);
    expect(CampaignGrounding.checked.asked).toBeGreaterThan(100);
  });
});
