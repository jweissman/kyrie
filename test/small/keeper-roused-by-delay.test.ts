import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { RowLit } from '../../src/frame/row-lit';
import type { Frame } from '../../src/creation/protocol';

// What spends the last of a keeper's patience begins their fight (Marks.rouses; OR-10913, a life walked by the gold on
// the page): at a walled stair the dead set to keep it had given their warning, the gold was "break the wall down", and
// they came on and felled the one who followed it. An act that takes the time they will not give says so on its row;
// and where their fight could end the one who plays, it is as beginning it is: asked first, and never gold. Since 31
// December the way back is gold there, as from any other foe beyond the company (OR-14120): with the step no gold and
// still the first row, two thieves had gone on by it, and the life ended.
const stair = (keepers: string): string => `
  Place road "the old workings" is site.
  Place mouth "the mouth" is room within road indoors.
  Place head "the stairhead" is room within road indoors.
  Place vault "the vault" is room within road indoors.
  Person keepers ${keepers} Temperament obedient. Lair head. }
  Company party "You" of 1 at mouth.
  Passage in "the way in" is path between mouth and head taking 9 minutes.
  Passage stair "the stair" is stair between head and vault taking 5 minutes.
  Thing wall "the wall across the stair" on stair {
    State standing blocking "A wall stands across the stair.".
    State broken "The wall lies in pieces on the steps.".
    Change tear "Break the wall down" from standing to broken needing brawn or crowbar.
  }
  Objective down when not been(party, vault) toward vault "Go down to {vault}.".
  Goal false.`;
const come = async (keepers: string, level: number, { more = '', said = /[Bb]reak the wall/ } = {}) => {
  const t = await Tiny.start(stair(keepers).replace('  Objective', `${more}\n  Objective`), { horizon: ['inhabitants', 'probing'], party: [{ name: 'Gytha', raceId: 'human', classId: 'warrior', level }] });
  t.follow('down');
  await t.play('To the stairhead');
  const act = t.glance.acts.find(a => said.test(a.label))!;
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  const question = QuestionAsked.settle(t.session, frame);
  const row = question.place!.rows.find(r => said.test(r.label))!;
  return { act, row, t, place: question.place! };
};
describe('an act that outlasts a keeper\'s patience', () => {
  it('is no gold where their fight could end the one who plays, and says what it begins', async () => {
    const { act, row, t } = await come('"the spiders" at head { Role "spiders". Species spider. Numbers 2. Level 1.', 1);
    expect(row.note).toBe('The spiders will not wait for it');
    expect(act.marks).toEqual([expect.objectContaining({ kind: 'fight', ask: true,
      said: 'The spiders will not wait for it, and it means a fight: '
        + 'You may well lose to them.' })]);
    expect([act.continues, t.gold.map(a => a.label)]).toEqual([undefined, ['To the mouth']]);
    const said = 'The spiders warn you off, and are beyond you as you are: go back while you can.';
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said });
  });
  it('is gold still where the fight is no danger, its row saying who will not wait', async () => {
    const { act, row } = await come('"the rat" at head { Role "a rat". Species rat. Numbers 1. Level 1.', 6);
    expect(row.note).toBe('The rat will not wait for it');
    expect([act.continues, act.marks]).toEqual([true, [{ kind: 'warned', said: 'The rat will not wait for it' }]]);
  });
  // A thing to look at that has one act is drawn as that act, and the row bears what the act does: under the eyes of a
  // burned man, "Lever the jammed counterweight free" stood with no mark (gold-rounds, s0's warrior; OR-13095).
  it('is marked a danger where it is the one thing to be done with something looked at', async () => {
    const more = `Thing wheel "a jammed wheel" at head { State jammed "It is jammed.". State free "It turns.".
      Change lever "Lever the wheel free" from jammed to free needing brawn or crowbar. }`;
    const { row, place } = await come('"the spiders" at head { Role "spiders". Species spider. Numbers 2. Level 1.', 1,
      { more, said: /wheel/ });
    expect([row.label, RowLit.bears(place, row, 'danger')]).toEqual(['Lever the wheel free', true]);
  });
  // Six coin for the lantern's loan had been said to bring the Tallymen on, of the coin that has them stand aside
  // (OR-11102, s7's commoner).
  it('is not said of an act that settles with them and cannot fail', async () => {
    const more = `Action feed(actor: group, site: place) "Leave the spiders the sheep, and wait" before keepers {
      Requires able(actor) and at(actor, site) and at(keepers, site) and not tolerates(keepers, actor). Time 60 minutes.
      On success { Assert tolerates(keepers, actor). } }`;
    const { act, t } = await come('"the spiders" at head { Role "spiders". Species spider. Numbers 2. Level 1.', 1,
      { more, said: /[Ll]eave the spiders/ });
    expect([t.screen.warned?.by, act.marks]).toEqual(['the spiders', []]);
  });
  // Beside what answers them and risks no more than their fight does, the step is not first of the four: a mage of k7,
  // led to unsay the glyph before the driving off of the little dragons that had warned her off, died of it (OR-11709).
  // The way back is before both (it was last): driving them off is likely and not sure, and failing it is the same
  // fight (OR-14122).
  it('comes after the way back, and after what would send them off', async () => {
    const led = async (more = '') => (await come('"the spiders" at head { Role "spiders". Species spider. Numbers 2. Level 1.',
      1, { more })).t.glance.acts.map(a => a.whys?.includes('retreat') ? 'back' : a.label.split(' · ')[0]);
    expect(await led('Initially Assert bandSort(keepers, sort_beast).'))
      .toEqual(['back', 'Drive off the spiders', 'Break the wall down']);
    expect(await led()).toEqual(['back', 'Break the wall down']);
  });
});
