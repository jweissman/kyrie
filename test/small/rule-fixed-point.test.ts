import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A watch's rules come to a fixed point, whatever order they are declared in (OR-7793): a rule that reads what a
// rule declared after it wrote in the same watch fires in that watch, and a rule comparing two measures fires where
// the one passes the other. Each rule fires at most once a pass, so rules that write each other's grounds still end.
describe('a watch\'s rules, to a fixed point', () => {
  it('fires a rule on a fact a rule declared after it asserted in the same watch', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Relation rung(group). Relation answered(group).
      Action wait(actor: group) "Wait a while" { Time 1. }
      Rule b when rung(party) and not answered(party) { Assert answered(party). }
      Rule a when not rung(party) { Assert rung(party). }
      Goal false.`, { horizon: [] });
    await t.play('Wait a while');
    expect([t.journey.holds('rung', 'party'), t.journey.holds('answered', 'party')]).toEqual([true, true]);
  });
  it('fires a rule comparing two measures', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Measure owed(group). Measure paid(group). Relation squared(group).
      Initially Set owed(party) to 3. Initially Set paid(party) to 5.
      Action wait(actor: group) "Wait a while" { Time 1. }
      Rule square when paid(party) > owed(party) and not squared(party) { Assert squared(party). }
      Goal false.`, { horizon: [] });
    await t.play('Wait a while');
    expect(t.journey.holds('squared', 'party')).toBe(true);
  });
  it('fires a rule comparing the clock with a measure and a sum', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Measure left(group). Relation gone(group). Relation back(group).
      Action wait(actor: group) "Wait a while" { Time 1. }
      Rule goes when not gone(party) { Assert gone(party). Set left(party) to watch(clock). }
      Rule returns when gone(party) and watch(clock) >= left(party) + 2 and not back(party) { Assert back(party). }
      Goal false.`, { horizon: [] });
    await t.play('Wait a while');
    expect(t.journey.holds('back', 'party')).toBe(false);
    await t.play('Wait a while', 'Wait a while');
    expect(t.journey.holds('back', 'party')).toBe(true);
  });
  it('ends where two rules write each other\'s grounds', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Relation lit(group). Measure turns(group).
      Action wait(actor: group) "Wait a while" { Time 1. }
      Rule on when not lit(party) { Assert lit(party). Increase turns(party) by 1. }
      Rule off when lit(party) { Retract lit(party). }
      Goal false.`, { horizon: [] });
    await t.play('Wait a while');
    expect(t.journey.holds('lit', 'party')).toBe(false);
  });
});
