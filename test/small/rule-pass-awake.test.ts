import { describe, expect, it } from 'bun:test';
// The campaign's tick first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { ModuleParser, ModuleWriter, World, type Change } from 'kyr-lang';
import { RuleWakes } from '../../src/campaign/rule-wakes';
import { RulePass } from '../../src/campaign/rule-pass';

// A rules pass reads the rules that may be awake off those filed nowhere and those woken (RuleWakes' awake), not off
// every rule asleep (OR-4881: 206,712 rules passed over asleep in the golden walk's legs, for 5,026 asked). Over
// seeded walks of writes, rules asked and fired as a pass asks them, every rule that is not asleep is among those
// awake says, wherever it can say (test/reads-oracle holds the pass itself to every rule solved afresh).
const m = ModuleParser.parse(`Module p "P" { Kind thing. Kind place. Relation at(thing, place) exclusive.
  Relation sent(thing). Relation rung(thing). Relation fed(thing). Relation done(thing).
  Entity reeve: thing "the reeve". Entity bell: thing "the bell". Entity hen: thing "the hen".
  Entity yard: place "the yard". Entity lane: place "the lane".
  Initially Assert at(reeve, lane). Initially Assert at(hen, lane).
  Rule ring when sent(bell) and not rung(bell) { Assert rung(bell). }
  Rule cry when sent(reeve) and not done(reeve) { Assert done(reeve). }
  Rule toll when rung(bell) and not done(bell) { Assert done(bell). }
  Rule feed when fed(?who) and not done(?who) { Assert done(?who). }
  Rule gate when at(reeve, yard) and not done(hen) { Assert done(hen). }
  Rule come when at(?who, yard) and sent(?who) { Retract sent(?who). } }`);
const things = ['reeve', 'bell', 'hen'], names = ['sent', 'rung', 'fed', 'done'];
// A seeded draw (a linear congruence), each walk its own.
function draws(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}
function write(next: () => number): Change[] {
  const pick = <T>(xs: T[]) => xs[Math.floor(next() * xs.length)]!;
  if (next() < 0.3) {
    return [{ kind: 'assert', call: ModuleWriter.call('at', pick(['reeve', 'hen']), pick(['yard', 'lane'])) }];
  }
  return [{ kind: next() < 0.6 ? 'assert' : 'retract', call: ModuleWriter.call(pick(names), pick(things)) }];
}
describe('the rules a pass asks, read off those awake', () => {
  it('holds every rule not asleep among those awake says, over seeded walks', () => {
    let said = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const next = draws(seed), wakes = RuleWakes.of(m);
      let w = new World(m).apply(m.initial);
      wakes.know(m.rules!);
      for (let step = 0; step < 30; step++) {
        w = w.apply(write(next));
        // A pass: each rule in its order, asked where it is not asleep, and what it fires written.
        for (const rule of m.rules!) {
          const asleep = wakes.asleep(w), awake = wakes.awake(asleep);
          if (awake) {
            said++;
            for (const r of m.rules!) {
              if (!wakes.sleeps(asleep, r)) { expect(awake[0].has(r) || awake[1].has(r)).toBe(true); }
            }
          }
          if (wakes.sleeps(asleep, rule)) { continue; }
          for (const [effects] of CampaignTick.instances(rule, w)) { w = w.apply(effects); }
        }
      }
    }
    expect(said).toBeGreaterThan(1000);
  });
  // The pass as it goes (RulePass): the places found awake as it begins, and after each write those it woke merged in
  // (RulePass.woke), hold every rule after the one asked that is not asleep (the bell rung by a rule before the toll
  // wakes the toll, later in the pass).
  it('keeps, write by write, every rule still to come that is not asleep among those it will ask', () => {
    const rules = m.rules!;
    let merged = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const next = draws(seed);
      let w = new World(m).apply(m.initial);
      for (let step = 0; step < 30; step++) {
        w = w.apply(write(next));
        let wakes = RuleWakes.of(m), asleep = wakes.asleep(w);
        let ahead = RulePass.ahead(rules, false, { wakes, asleep }, -1) ?? RulePass.rest(rules, false, -1);
        for (let i = ahead.shift(); i !== undefined; i = ahead.shift()) {
          const rule = rules[i]!;
          if (wakes.sleeps(asleep, rule)) { continue; }
          const was = asleep.n, before = w;
          for (const [effects] of CampaignTick.instances(rule, w)) { w = w.apply(effects); }
          if (w === before) { continue; }
          wakes = RuleWakes.of(m); asleep = wakes.asleep(w);
          if (asleep.fresh?.after === was && wakes.awake(asleep)) {
            merged++;
            ahead = RulePass.woke(rules, false, ahead, { fresh: asleep.fresh.of, after: i });
          } else { ahead = RulePass.ahead(rules, false, { wakes, asleep }, i) ?? RulePass.rest(rules, false, i); }
          for (let j = i + 1; j < rules.length; j++) {
            if (!wakes.sleeps(asleep, rules[j]!)) { expect(ahead.includes(j)).toBe(true); }
          }
        }
      }
    }
    expect(merged).toBeGreaterThan(50);
  });
  it('says nothing where some rule is filed in another line, and each is asked', () => {
    const wakes = RuleWakes.of(m), w = new World(m).apply(m.initial);
    for (const r of m.rules!) { CampaignTick.instances(r, w); }
    const other = new World(m).apply(m.initial);
    expect(wakes.awake(wakes.asleep(other))).toBeUndefined();
  });
});
