import { afterEach, describe, expect, it } from 'bun:test';
// The campaign's tick first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { ModuleLine, ModuleParser, ModuleWriter, World, type Change, type Module } from 'kyr-lang';
import { ReadsOracle } from '../../src/campaign/reads-oracle';
import { RuleWakes } from '../../src/campaign/rule-wakes';

// A rule held idle is held across a module joined to the world (OR-127): an installation only adds (its entities,
// relations, rules and queries new; its facts written into the world, each stamped), so a rule held idle in the
// module it was joined from is held in the joined one on the same keys, asleep where none of them has been written
// since, and asked again where the join wrote one. Unheld, every module a lazy placement took up had asked the
// country's every rule afresh as it settled (a1's first way to the tower: 140 ms of the act, three settles).
const call = ModuleWriter.call;
const assert = (name: string, ...args: string[]): Change => ({ kind: 'assert', call: call(name, ...args) });
const yard = ModuleParser.parse(`Module y "Y" { Kind thing. Kind place.
  Relation at(thing, place) exclusive. Relation company(thing). Relation travelsWith(thing, thing).
  Relation remarked(). Relation lit(thing).
  Entity party: thing "you". Entity keeper: thing "the keeper". Entity lamp: thing "the lamp".
  Entity yard: place "the yard". Entity lane: place "the lane".
  Initially Assert company(party). Initially Assert at(party, yard). Initially Assert at(keeper, yard).
  Rule remark when company(?c) and at(?c, yard) and travelsWith(keeper, ?c) and not remarked() { Assert remarked(). }
  Rule glow when lit(lamp) and not remarked() { Assert remarked(). }
  Goal false. }`);
// What an installation joins to it: a newcomer, and a rule of its own (the world's left as they were).
const joining = (from: Module, initial: Change[]): Module => ({ ...from,
  entities: [...from.entities, { id: 'tinker', type: 'thing', name: 'the tinker' }],
  rules: [...from.rules ?? [], { ...from.rules![1]!, id: 'tinker_glow' }], initial });
const solved = () => {
  const asked: string[] = [], oracle = CampaignTick.oracle;
  CampaignTick.oracle = (rule, w, why) => { asked.push(`${rule.id} ${why}`); oracle?.(rule, w, why); };
  return { asked, done: () => { CampaignTick.oracle = oracle; } };
};
describe('a rule held idle across a module joined to the world', () => {
  afterEach(() => { ReadsOracle.off(); });
  it('is held in the joined module where nothing it reads was written, and asked again where the join wrote it', () => {
    ReadsOracle.on();
    const w = new World(yard).apply(yard.initial);
    for (const rule of yard.rules!) { expect(CampaignTick.instances(rule, w)).toEqual([]); }
    // The tinker comes, and walks in with no one: nothing either rule reads is written.
    const quiet = joining(yard, [assert('at', 'tinker', 'lane')]);
    RuleWakes.joined(yard, quiet);
    const q = w.withModule(quiet).apply(quiet.initial), seen = solved();
    try {
      for (const rule of quiet.rules!) { expect(CampaignTick.instances(rule, q)).toEqual([]); }
    } finally { seen.done(); }
    // Each held rule passed over unsolved (the oracle solving it afresh behind), the joined one asked for itself.
    expect(seen.asked).toEqual(['remark unwritten', 'glow unwritten']);
    expect(RuleWakes.of(quiet).sleeps(RuleWakes.of(quiet).asleep(q), yard.rules![0]!)).toBe(true);
    // The tinker comes with the lamp lit: the rule held on it is asked again, and holds.
    const lit = joining(yard, [assert('lit', 'lamp')]);
    RuleWakes.joined(yard, lit);
    const l = w.withModule(lit).apply(lit.initial);
    expect(CampaignTick.instances(yard.rules![1]!, l).length).toBe(1);
    expect(CampaignTick.instances(yard.rules![0]!, l)).toEqual([]);
  });
  it('is asked afresh in a module not joined from its own', () => {
    const w = new World(yard).apply(yard.initial);
    for (const rule of yard.rules!) { CampaignTick.instances(rule, w); }
    const other = joining(yard, []), seen = solved();
    try {
      for (const rule of yard.rules!) { CampaignTick.instances(rule, w.withModule(other)); }
    } finally { seen.done(); }
    expect(seen.asked).toEqual([]);
    expect(RuleWakes.descends(other, ModuleLine.mark(yard))).toBe(false);
  });
  it('is held through joins at any remove, and keeps no module joined from alive', () => {
    const a = joining(yard, []), b = joining(a, []);
    RuleWakes.joined(yard, a); RuleWakes.joined(a, b);
    expect(RuleWakes.descends(b, ModuleLine.mark(yard))).toBe(true);
    expect(RuleWakes.descends(yard, ModuleLine.mark(b))).toBe(false);
    expect(RuleWakes.descends(b, undefined)).toBe(false);
  });
});
