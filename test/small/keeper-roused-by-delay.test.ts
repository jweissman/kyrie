import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import type { Frame } from '../../src/creation/protocol';

// What spends the last of a keeper's patience begins their fight (Marks.rouses; OR-10913, a life walked by the gold on
// the page): at a walled stair the dead set to keep it had given their warning, the gold was "break the wall down", and
// they came on and felled the one who followed it. An act that takes the time they will not give says so on its row;
// and where their fight could end the one who plays, it is as beginning it is: asked first, and never gold.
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
  const act = t.glance.acts.find(a => said.test(a.label));
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  const question = QuestionAsked.settle(t.session, frame);
  return { act, row: question.place!.rows.find(r => said.test(r.label))!, t };
};
describe('an act that outlasts a keeper\'s patience', () => {
  // Nor is it led, plain, as a snare or a drop is: the spiders' fight is one the page never leads into (LedFight), and
  // three of the second level, led to cross a plate under their eyes, had fallen to it. What keeps the aim is said.
  it('is not led where their fight could end the one who plays, and says what it begins', async () => {
    const { act, row, t } = await come('"the spiders" at head { Role "spiders". Species spider. Numbers 2. Level 1.', 1);
    expect(row.note).toBe('The spiders will not wait for it');
    expect(row.marks).toEqual([expect.objectContaining({ kind: 'fight', ask: true, kept: 'never',
      said: 'The spiders will not wait for it, and it means a fight: You may well lose to them.' })]);
    expect([act, t.gold]).toEqual([undefined, []]);
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier',
      said: expect.stringContaining('The way on, to the vault, is held by more than you can take as you stand.') });
  });
  it('is gold still where the fight is no danger, its row saying who will not wait', async () => {
    const { act, row } = await come('"the rat" at head { Role "a rat". Species rat. Numbers 1. Level 1.', 6);
    expect(row.note).toBe('The rat will not wait for it');
    expect([act?.continues, act?.marks]).toEqual([true, [{ kind: 'warned', said: 'The rat will not wait for it' }]]);
  });
  // Six coin for the lantern's loan had been said to bring the Tallymen on, of the coin that has them stand aside
  // (OR-11102, s7's commoner).
  it('is not said of an act that settles with them and cannot fail', async () => {
    const more = `Action feed(actor: group, site: place) "Leave the spiders the sheep, and wait" before keepers {
      Requires able(actor) and at(actor, site) and at(keepers, site) and not tolerates(keepers, actor). Time 60 minutes.
      On success { Assert tolerates(keepers, actor). } }`;
    const { act, t } = await come('"the spiders" at head { Role "spiders". Species spider. Numbers 2. Level 1.', 1,
      { more, said: /[Ll]eave the spiders/ });
    expect([t.screen.warned?.by, act?.marks]).toEqual(['the spiders', []]);
  });
  // What answers them, and risks no more than their fight does, leads in its place: a mage of k7, led to unsay the
  // glyph before the driving off of the little dragons that had warned her off, died of it (OR-11709).
  it('gives way to what would send them off, and to the way back', async () => {
    const led = async (more = '') => (await come('"the spiders" at head { Role "spiders". Species spider. Numbers 2. Level 1.',
      1, { more })).t.glance.acts.map(a => a.why === 'retreat' ? 'back' : a.label.split(' · ')[0]);
    expect(await led('Initially Assert bandSort(keepers, sort_beast).'))
      .toEqual(['Drive off the spiders', 'back']);
    expect(await led()).toEqual(['back']);
  });
});
