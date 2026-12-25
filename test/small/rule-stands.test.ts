import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A rule that speaks and leaves its own condition standing (OR-11504): its words are news when the condition comes to
// hold, and none while it goes on holding. Told at every watch it had been, whole and as new: a forged word found "in
// the morning" at every watch of a day, a feast's doors opened at every blow of a fight in its hall.
describe('a rule whose condition goes on holding', () => {
  const world = (rules: string) => Tiny.start(`
    Place yard "The yard" is room.
    Place barn "The barn" is room.
    Passage door "the barn door" is door between yard and barn.
    Company party "You" of 1 at yard.
    Relation lit(place). Relation seen(group). Measure depth(place).
    Action light(actor: group, site: place) "Light the brazier" { Time 1. Requires at(actor, site) and not lit(site).
      On success { Assert lit(site). } }
    Action douse(actor: group, site: place) "Douse the brazier" { Time 1. Requires at(actor, site) and lit(site).
      On success { Retract lit(site). } }
    ${rules}
    Goal false.`, { horizon: [] });
  const heard = async (t: Awaited<ReturnType<typeof world>>, typed: string[]) => {
    const said: boolean[] = [];
    for (const press of typed) { await t.play(press); said.push(t.journey.latest.includes('The brazier catches.')); }
    return said;
  };
  it('is told as it comes to hold, and not again while it holds', async () => {
    const t = await world('Rule catches when lit(yard) says "The brazier catches." { }');
    expect(await heard(t, ['Light the brazier', 'Wait a while', 'Wait a while'])).toEqual([true, false, false]);
  }, 20000);
  it('is told again where it has let go and come to hold once more', async () => {
    const t = await world('Rule catches when lit(yard) says "The brazier catches." { }');
    expect(await heard(t, ['Light the brazier', 'Douse the brazier', 'Wait a while', 'Light the brazier']))
      .toEqual([true, false, false, true]);
  }, 20000);
  it('is silent too where what it writes is written already', async () => {
    const t = await world('Rule catches when lit(yard) says "The brazier catches." { Assert seen(party). }');
    expect(await heard(t, ['Light the brazier', 'Wait a while', 'Wait a while'])).toEqual([true, false, false]);
  }, 20000);
  it('is told each time it changes something', async () => {
    const t = await world('Rule catches when lit(yard) says "The brazier catches." { Increase depth(yard) by 1. }');
    expect(await heard(t, ['Light the brazier', 'Wait a while', 'Wait a while'])).toEqual([true, true, true]);
  }, 20000);
  it('is not told again to a company that heard it, went out of hearing and came back while it held', async () => {
    const t = await world('Rule catches at yard when lit(yard) says "The brazier catches." { }');
    expect(await heard(t, ['Light the brazier', 'To the barn', 'Wait a while', 'To the yard']))
      .toEqual([true, false, false, false]);
  }, 20000);
  it('keeps with the game only those that hold still', async () => {
    const t = await world('Rule catches when lit(yard) says "The brazier catches." { }\n'
      + 'Rule cold when not lit(yard) says "It is cold." { }');
    await t.play('Light the brazier'); await t.play('Wait a while');
    expect(Object.keys(t.campaign.state.standing ?? {})).toEqual(['t__catches']);
  }, 20000);
});
