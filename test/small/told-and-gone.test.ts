import { describe, expect, it } from 'bun:test';
import { AimGrown } from '../../src/presentation/aim-grown';
import { Tiny } from '../support/tiny';

// Somebody told of as looking for work who has gone from where they were said to be (DR-510: the hands of a village
// keep hours, and one named on a life's first page as on the green is in the fields from noon). The company had been
// led to the green for him from every place but the green, over and over, and told there of other work in
// hand. Since a page that names somebody is to be true of them (OR-14161), they are named no more: another who is there
// is asked who would come, and with nobody there it is no place to go.
const country = `
  Place wild "the fells" is wilderness.
  Place moor "the moor" is room within wild outdoors.
  Place stones "the old stones" is room within wild outdoors.
  Place fields "the fields" is room within wild outdoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place hall "the hall of bones" is room within barrow indoors.
  Passage track "the track to the barrow" is path between moor and mouth.
  Passage stair "the stair" is path between mouth and hall.
  Passage climb "the climb" is path between moor and stones.
  Company party "You" of 1 at moor. Initially Set quantity(party, gold) to 5. Initially Set quantity(party, rations) to 6.
  Person dead "the restless dead" at hall { Role "bones, and awake". Species wolf. Numbers 4. Level 4. Lair hall. }
  Person nell "Nell" at NELL { Role "a soldier". Ancestry human. Calling warrior. Peaceable. }
  MORE
  Initially Assert willing(nell, party). Initially Set hire(nell) to 4.
  Entity work: fact "At the old stones, Nell, a soldier, is looking for work.".
  Initially Assert established(work). Initially Assert knows(party, work). Initially Assert tellsWhere(work, nell, stones).
  Relation delved(group).
  Objective delve when not delved(party) toward hall "Go down into the barrow.".
  Goal false.`;
const start = async (nell: string, more = '') => (await Tiny.start(country.replace('NELL', nell).replace('MORE', more),
  { party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }],
    horizon: ['belongings', 'services', 'inhabitants', 'bonds'] })).follow('delve');
const said = (t: Tiny) => [t.gold.map(a => a.label), t.glance.continuance?.said];

describe('somebody told of who is not where they were said to be', () => {
  it('is neither named nor looked for, with nobody there', async () => {
    const t = await start('fields');
    await t.play('To the barrow\'s mouth', 'To the moor');
    expect(said(t)).toEqual([[], expect.stringMatching(new RegExp(`: ${AimGrown.more}$`))]);
  });
  it('is not named, and whoever is there is asked who would come', async () => {
    const t = await start('fields', 'Person oda "Oda" at stones { Role "a shepherd". Ancestry human. Peaceable. }');
    await t.play('To the barrow\'s mouth', 'To the moor');
    expect(said(t)).toEqual([['To the old stones'], expect.stringContaining('ask at the old stones who would go with you.')]);
    expect(t.glance.continuance!.said).not.toContain('Nell');
  });
  it('is asked there, where they are', async () => {
    const t = await start('stones');
    await t.play('To the barrow\'s mouth', 'To the moor', 'To the old stones');
    expect(said(t)).toEqual([['Talk to Nell'], expect.stringContaining('ask Nell, at the old stones, to go with you.')]);
  });
});
