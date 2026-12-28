import { describe, expect, it } from 'bun:test';
// The campaign's tick first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { KeyedReads, ModuleParser, ModuleWriter, World, type Change } from 'kyr-lang';
import { RuleTimers } from '../../src/campaign/rule-timers';
import { RuleWakes } from '../../src/campaign/rule-wakes';

// A rule held idle on a reading of the clock is held to when that reading lets it hold (OR-2071, RuleTimers): a meal
// waiting on watch(clock) >= nextMeal(?g) is woken by the watch of the soonest meal, not by every watch's tick; a
// closed part (watch(clock) >= 5) by the fifth watch; anything else it reads, written, wakes it as before. Held to
// the full computation: at every watch, whether it is asked is whether it holds, or something it reads was written.
const call = ModuleWriter.call;
const m = ModuleParser.parse(`Module t "T" { Kind thing. Kind clock. Entity clock: clock "the clock".
  Measure watch(clock). Measure hour(clock). Measure nextMeal(thing). Relation eats(thing). Relation fed(thing).
  Relation rung(). Relation shut().
  Entity hen: thing "the hen". Entity goat: thing "the goat".
  Initially Assert eats(hen). Initially Assert eats(goat).
  Initially Set nextMeal(hen) to 6. Initially Set nextMeal(goat) to 4.
  Rule meal when eats(?g) and watch(clock) >= nextMeal(?g) and not fed(?g) { Assert fed(?g). }
  Rule bell when watch(clock) >= 5 and not rung() { Assert rung(). }
  Rule dusk when hour(clock) < 3 and shut() { Retract shut(). }
  Goal false. }`);
const [meal, bell, dusk] = m.rules!;
const tick = (w: World, n: number): World => w.apply([{ kind: 'set', call: call('watch', 'clock'),
  value: ModuleWriter.number(n) }, { kind: 'set', call: call('hour', 'clock'), value: ModuleWriter.number(10 - n) }]);
const tickless = (w: World, n: number): World => w.apply([{ kind: 'set', call: call('watch', 'clock'),
  value: ModuleWriter.number(n) }]);
// Whether the pass would ask a rule in this world: woken by what it reads, or its reading come to it.
const asked = (w: World, rule = meal!) => {
  const wakes = RuleWakes.of(m);
  return !wakes.sleeps(wakes.asleep(w), rule) || RuleTimers.due((CampaignTick as unknown as
    { idle: WeakMap<object, { timer?: Parameters<typeof RuleTimers.due>[0] }> }).idle.get(rule)?.timer, w);
};

describe('a rule held to the clock', () => {
  it('is held on all it reads but the clock, and to the watch of the soonest binding', () => {
    const w = tick(new World(m).apply(m.initial), 1);
    expect(CampaignTick.instances(meal!, w)).toEqual([]);
    const keys = RuleWakes.of(m).why(meal!, w)!.keys.map(k => KeyedReads.said(k));
    expect(keys).not.toContain('watch(clock, ·)');
    // Each eater's own meal, as the solve read it (OR-2070: held on what it read, not on every meal of the world).
    expect(keys).toEqual(expect.arrayContaining(['eats', 'nextMeal(hen, ·)', 'nextMeal(goat, ·)']));
  });
  it('is asked at the watch it may hold at, and not before', () => {
    let w = tick(new World(m).apply(m.initial), 1);
    for (const r of m.rules!) { CampaignTick.instances(r, w); }
    const seen: [number, boolean, boolean][] = [];
    for (let n = 2; n <= 8; n++) {
      w = tick(w, n);
      const holds = CampaignTick.solved(meal!, w).length > 0, ask = asked(w);
      seen.push([n, ask, holds]);
      if (ask) {
        const found = CampaignTick.instances(meal!, w);
        // Fed, it is asked again in the world its meal left, as the pass asks it (the rules asleep read there first).
        if (found.length) {
          w = w.apply(found.flatMap(([c]) => c as Change[])); RuleWakes.of(m).asleep(w);
          CampaignTick.instances(meal!, w);
        }
      }
    }
    // The goat's meal at the fourth watch, the hen's at the sixth: asked then, and not between.
    expect(seen.filter(([, ask]) => ask).map(([n]) => n)).toEqual([4, 6]);
    expect(seen.every(([, ask, holds]) => ask || !holds)).toBe(true);
  });
  it('wakes on anything else it reads, written', () => {
    let w = tick(new World(m).apply(m.initial), 1);
    CampaignTick.instances(meal!, w);
    w = w.apply([{ kind: 'set', call: call('nextMeal', 'goat'), value: ModuleWriter.number(2) }]);
    expect(asked(w)).toBe(true);
  });
  // The clock's reading comes, whenever it was last written, so a rule another part keeps from holding is held on that
  // one: guests no one has met were asked again as their hour came round (the golden walk's newcomers, 28 December).
  it('is held on another part that fails alone before the clock, though the clock was written longer ago', () => {
    const late = ModuleParser.parse(`Module u "U" { Kind thing. Kind clock. Entity clock: clock "the clock".
      Measure watch(clock). Relation met(thing). Relation gone(thing). Entity guest: thing "the guest".
      Rule leaves when watch(clock) >= 5 and met(guest) { Assert gone(guest). }
      Goal false. }`), leaves = late.rules![0]!;
    const w = tickless(new World(late), 1).apply([{ kind: 'assert', call: call('met', 'guest') }])
      .apply([{ kind: 'retract', call: call('met', 'guest') }]);
    expect(CampaignTick.instances(leaves, w)).toEqual([]);
    expect(RuleWakes.of(late).why(leaves, w)!.keys.map(k => KeyedReads.said(k))).toEqual(['met(guest, ·)']);
    const there = tickless(w, 5).apply([{ kind: 'assert', call: call('met', 'guest') }]);
    expect(CampaignTick.instances(leaves, there)).toHaveLength(1);
  });
  // A query's reads are filed by name alone (KeyedReads.of), and one that read the clock had not been seen to: a rule
  // that asked the clock once itself and once through a query was held to the first, and never asked at the second
  // (the messenger who comes in the last watch of a night: OR-12577).
  it('is not held to one reading of the clock where a query of its own asks another', () => {
    const night = ModuleParser.parse(`Module v "V" { Kind thing. Kind clock. Entity clock: clock "the clock".
      Measure watch(clock). Measure wakes(thing). Measure due(thing). Relation asleep(thing). Relation called(thing).
      Entity you: thing "you".
      Query waking(t: thing) means asleep(t) and watch(clock) == wakes(t).
      Rule calls when asleep(?t) and watch(clock) >= due(?t) and waking(?t) and not called(?t) { Assert called(?t). }
      Goal false. }`), calls = night.rules![0]!;
    let w = tickless(new World(night).apply([{ kind: 'assert', call: call('asleep', 'you') },
      { kind: 'set', call: call('due', 'you'), value: ModuleWriter.number(2) },
      { kind: 'set', call: call('wakes', 'you'), value: ModuleWriter.number(5) }]), 1);
    const found: number[] = [];
    for (let n = 1; n <= 6; n++) { w = tickless(w, n); if (CampaignTick.instances(calls, w).length) { found.push(n); } }
    expect(found).toEqual([5]);
  });
  it('holds a closed part to its watch, and a reading that falls to where it waits', () => {
    let w = tick(new World(m).apply([...m.initial, { kind: 'assert', call: call('shut') }]), 1);
    for (const r of [bell!, dusk!]) { expect(CampaignTick.instances(r, w)).toEqual([]); }
    const asks: string[] = [];
    for (let n = 2; n <= 8; n++) {
      w = tick(w, n);
      for (const r of [bell!, dusk!]) {
        if (asked(w, r)) { asks.push(`${r.id}@${n}`); CampaignTick.instances(r, w); }
        expect(asked(w, r) || !CampaignTick.solved(r, w).length).toBe(true);
      }
    }
    // The bell at the fifth watch (and on, until it is rung), dusk once the hour falls below three (the eighth).
    expect(asks).toEqual(['bell@5', 'bell@6', 'bell@7', 'bell@8', 'dusk@8']);
  });
});
