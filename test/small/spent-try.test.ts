import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The aim's own act, failed twice, is worth another try once something it turned on has changed, and until then the
// page says so and never that nothing here would further the aim (OR-13212). At the iron in the Dowager's side an even
// throw lost twice was never led again; Dair Sourlow, twice not told that his milk was bitter, was asleep and awake
// again the next morning with nothing led to him, and the life left Quarn for good.
const yard = `
  Place yard "the yard" is room outdoors.
  Place lane "the lane" is room outdoors.
  Passage gate "the gate" is path between yard and lane.
  Company party "You" of 1 at yard.
  Entity dc_ditch: difficulty "against the ditch".
  Initially Set toBeat(dc_ditch) to 16.
  Kind bar "an iron bar" is gear worth 1 weighing 1 granting brawn described "A bar as long as an arm.".
  Place loft "the loft" is room indoors.
  Item bar_item "an iron bar" is bar at loft.
  Relation lifted(group). Relation dug(group). Relation sunk(group).
  Action heave(actor: group, site: place) "Heave the cart out of the ditch" {
    Time 1 hours.
    Requires able(actor) and company(actor) and at(actor, site) and at(actor, yard) and not lifted(actor).
    Resolve check(actor, brawn, dc_ditch).
    On success { Assert lifted(actor). }
    Result "The cart comes up.". Otherwise "The cart will not shift.".
  }
  Action dig(actor: group, site: place) "Dig the bank away" {
    Requires able(actor) and company(actor) and at(actor, site) and not dug(actor).
    On success { Assert dug(actor). Decrease toBeat(dc_ditch) by 3. }
    Result "The bank is lower than it was.".
  }
  Action sink(actor: group, site: place) "Let the ditch fill" {
    Requires able(actor) and company(actor) and at(actor, site) and not sunk(actor).
    On success { Assert sunk(actor). Increase toBeat(dc_ditch) by 20. }
    Result "The water comes up over the axle.".
  }
  Action find_bar(actor: group, site: place) "Take the bar off the wall" {
    Requires able(actor) and company(actor) and at(actor, site) and not holding(actor, bar).
    On success { Give bar_item to actor. }
    Result "It is heavy.".
  }
  Action sit(actor: group, site: place) "Sit by the cart until tomorrow" {
    Time 20 hours.
    Requires able(actor) and company(actor) and at(actor, site).
    Result "It gets dark, and then it gets light.".
  }
  Relation asked(group).
  Action ask(actor: group, site: place) "Call down the lane" {
    Requires able(actor) and company(actor) and at(actor, site) and at(actor, lane) and not asked(actor).
    On success { Assert asked(actor). }
    Result "Nobody comes.".
  }
  Objective cart when not lifted(party) toward yard "Get the cart out of the ditch.".
  Objective call when not asked(party) toward lane "Call down the lane for somebody.".
  Goal false.`;
const party = [{ name: 'Aud', raceId: 'human' as const, classId: 'mage' as const }];
const heaving = (command?: string) => /^t__heave\(/.test(command ?? '');
const gold = (t: Tiny) => t.gold.some(a => a.continues && heaving(a.command ?? a.for));
const heave = async (t: Tiny, times: number) => {
  for (let n = 0; n < times; n++) {
    await t.perform('t__heave(party,t__yard)');
    expect(t.campaign.history.at(-1)!.result).toBe('failure');
  }
  t.follow('cart');
};
const spent = async () => {
  const t = await Tiny.start(yard, { horizon: ['belongings'], party });
  t.journey.roll('fail');
  await heave(t, 2);
  return t;
};
const after = async (t: Tiny, act: string) => { await t.perform(`t__${act}(party,t__yard)`); t.follow('cart'); };
describe('an act of the aim\'s that has failed twice', () => {
  it('is not led again as things stand, and the page says that it failed and what would make it worth another', async () => {
    const t = await spent();
    expect(gold(t)).toBe(false);
    expect(t.glance.continuance?.said).toContain('Heave the cart out of the ditch: that has failed twice.');
    expect(t.glance.continuance?.said).not.toContain('nothing that would further it');
  });
  it('gives way to other work meanwhile, and is come back to when it is worth another try, the page saying so', async () => {
    const t = await spent(), again = 'Resolve to get the cart out of the ditch';
    expect(t.gold.map(a => a.label)).toEqual(['Resolve to call down the lane for somebody']);
    t.follow('call');
    await t.play('To the lane');
    expect(t.glance.acts.map(a => a.label)).not.toContain(again);
    await t.perform('t__sit(party,t__lane)');
    expect(t.gold.map(a => a.label)).toEqual([again]);
    expect(t.glance.continuance?.said).toBe('Heave the cart out of the ditch: that is worth another try now.');
  });
  for (const [what, act] of [['a day has turned', 'sit'], ['what it must beat is eased', 'dig'],
    ['a tool for it is in hand', 'find_bar']] as const) {
    it(`is led again, gold, once ${what}, for two tries more`, async () => {
      const t = await spent();
      await after(t, act);
      expect(gold(t)).toBe(true);
      await heave(t, 1);
      expect(gold(t)).toBe(true);
      await heave(t, 1);
      expect(gold(t)).toBe(false);
    });
  }
  it('is not led again, however long is slept on it, where it cannot come off, and that is said', async () => {
    const t = await spent();
    for (const act of ['dig', 'sink', 'sit']) { await after(t, act); }
    expect(gold(t)).toBe(false);
    expect(t.glance.continuance?.said).toContain('that cannot come off as you are');
  });
});
