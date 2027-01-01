import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A module's rules that settle (Rules settle) come to a fixed point in a watch, whatever order they are declared in
// (OR-7793): a rule that reads what a rule declared after it wrote in the same watch fires in that watch. Each fires
// at most once a pass, so rules that write each other's grounds still end. Every other module keeps the order: a rule
// is asked once a pass, and one reading what a later rule wrote waits for the next watch. A rule comparing two
// measures fires where the one passes the other, in either. A game begins with its rules fired once, as a watch
// fires them, before anyone acts (OR-7975): the start is their first pass.
const rung = `Place yard "the yard" is room. Company party "You" of 1 at yard.
      Relation rung(group). Relation answered(group).
      Action wait(actor: group) "Wait a while" { Time 1. }
      Rule b when rung(party) and not answered(party) { Assert answered(party). }
      Rule a when not rung(party) { Assert rung(party). }
      Goal false.`;
describe('a watch\'s rules, to a fixed point', () => {
  it('keeps a module\'s order by default: a rule on what a later rule asserted waits a watch', async () => {
    const t = await Tiny.start(rung, { horizon: [] });
    expect(t.journey.holds('rung', 'party')).toBe(true);
    const later = t.journey.holds('answered', 'party');
    await t.play('Wait a while');
    expect([later, t.journey.holds('answered', 'party')]).toEqual([false, true]);
  });
  it('fires a rule on a fact a rule declared after it asserted in the same watch, where its rules settle', async () => {
    const t = await Tiny.start(`Rules settle. ${rung}`, { horizon: [] });
    expect([t.journey.holds('rung', 'party'), t.journey.holds('answered', 'party')]).toEqual([true, true]);
    await t.play('Wait a while');
    expect([t.journey.holds('rung', 'party'), t.journey.holds('answered', 'party')]).toEqual([true, true]);
  });
  // Fired once as the game begins, before anyone acts, as the reference begins a module (OR-7975).
  it('fires a module\'s rules as it begins, before anyone acts', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Relation rung(group). Measure peals(group).
      Action wait(actor: group) "Wait a while" { Time 1. }
      Rule ring when not rung(party) { Assert rung(party). Increase peals(party) by 1. }
      Goal false.`, { horizon: [] });
    expect([t.journey.holds('rung', 'party'), t.journey.measure('peals', 'party')]).toEqual([true, 1]);
    await t.play('Wait a while');
    expect(t.journey.measure('peals', 'party')).toBe(1);
  });
  it('fires a rule comparing two measures', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Measure owed(group). Measure paid(group). Relation squared(group).
      Initially Set owed(party) to 3. Initially Set paid(party) to 5.
      Action wait(actor: group) "Wait a while" { Time 1. }
      Rule square when paid(party) > owed(party) and not squared(party) { Assert squared(party). }
      Goal false.`, { horizon: [] });
    expect(t.journey.holds('squared', 'party')).toBe(true);
    await t.play('Wait a while');
    expect(t.journey.holds('squared', 'party')).toBe(true);
  });
  it('fires a rule comparing the clock with a measure and a sum', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Measure left(group). Relation gone(group). Relation back(group).
      Action wait(actor: group) "Wait a while" { Time 1. }
      Rule goes when not gone(party) { Assert gone(party). Set left(party) to watch(clock). }
      Rule returns when gone(party) and watch(clock) >= left(party) + 2 and not back(party) { Assert back(party). }
      Goal false.`, { horizon: [], unread: true });
    await t.play('Wait a while');
    expect(t.journey.holds('back', 'party')).toBe(false);
    await t.play('Wait a while', 'Wait a while');
    expect(t.journey.holds('back', 'party')).toBe(true);
  });
  it('ends where two rules write each other\'s grounds', async () => {
    const t = await Tiny.start(`Rules settle. Place yard "the yard" is room. Company party "You" of 1 at yard.
      Relation lit(group). Measure turns(group).
      Action wait(actor: group) "Wait a while" { Time 1. }
      Rule on when not lit(party) { Assert lit(party). Increase turns(party) by 1. }
      Rule off when lit(party) { Retract lit(party). }
      Goal false.`, { horizon: [], unread: true });
    await t.play('Wait a while');
    expect(t.journey.holds('lit', 'party')).toBe(false);
  });
  // A rule held to the clock is held on what working out its watch read: a meal found idle with nothing to eat, before
  // its hour, waited on no watch and woke on no food bought (the lantern's rest, under either order).
  it('wakes a rule held to the clock when what its hour was worked out from is written', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Relation hungers(group). Measure due(group). Measure food(group).
      Initially Assert hungers(party). Initially Set due(party) to 3.
      Action wait(actor: group) "Wait a while" { Time 1. }
      Action buy(actor: group) "Buy a loaf" { Time 1. On success { Increase food(actor) by 1. } }
      Rule supper when hungers(?g) and watch(clock) >= due(?g) and food(?g) >= 1 {
        Decrease food(?g) by 1. Increase due(?g) by 100. }
      Goal false.`, { horizon: [], unread: true });
    await t.play('Wait a while', 'Buy a loaf', 'Wait a while', 'Wait a while', 'Wait a while');
    expect(t.journey.measure('food', 'party')).toBe(0);
  });
});

// A module's turn does not depend on how its declarations are split across files (OR-8052): `Rules settle.` is the
// module's, said in any of its files, and the rules of every file come to rest whichever file is named first. Read
// as the saying file's alone, a script lowered beside its companion Kyr (which says it) could never settle.
describe('a module of two files, in either order', () => {
  const setup = `Place yard "the yard" is room. Company party "You" of 1 at yard.
      Relation rung(group). Relation answered(group). Measure peals(group).
      Action wait(actor: group) "Wait a while" { Time 1. }
      Goal false.`;
  const answers = 'Rule b when rung(party) and not answered(party) { Assert answered(party). }';
  const rings = 'Rule a when not rung(party) { Assert rung(party). Increase peals(party) by 1. }';
  // What holds as the game begins (its rules fired once, before anyone acts: OR-7975), and after a watch.
  const played = async (files: string[]) => {
    const t = await Tiny.start(files, { horizon: [] });
    const held = () => [t.journey.holds('rung', 'party'), t.journey.holds('answered', 'party'),
      t.journey.measure('peals', 'party')];
    const begun = held();
    await t.play('Wait a while');
    return { begun, after: held() };
  };
  it('plays the same turn either way where the module settles, said in a file without rules', async () => {
    const [one, other] = [await played([`Rules settle. ${setup}`, answers, rings]),
      await played([`Rules settle. ${setup}`, rings, answers])];
    expect(one).toEqual({ begun: [true, true, 1], after: [true, true, 1] });
    expect(other).toEqual(one);
  });
  it('keeps each file\'s order where the module does not settle: the later file\'s rule is read after', async () => {
    const [late, soon] = [await played([setup, answers, rings]), await played([setup, rings, answers])];
    expect([late.begun, soon.begun]).toEqual([[true, false, 1], [true, true, 1]]);
    expect(late.after).toEqual(soon.after);
  });
});
