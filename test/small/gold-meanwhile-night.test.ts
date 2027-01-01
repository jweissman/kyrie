import { describe, expect, it } from 'bun:test';
import { AimGrown } from '../../src/presentation/aim-grown';
import { Tiny } from '../support/tiny';

// Someone who would come along is past a hill the page asks about by night, the cold down on it and no shelter there
// (OR-11792). s8's warrior, told on one field that Kellen at the old stones was looking for work, and led toward him,
// was told at the next only to look at Brookvillage, and led back; so to and fro till midnight.
const country = `
  Place wild "the fells" is wilderness.
  Place moor "the moor" is room within wild outdoors.
  Place pass "the top of the pass" is room within wild outdoors.
  Place stones "the old stones" is room within wild outdoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place hall "the hall of bones" is room within barrow indoors.
  Passage track "the track to the barrow" is path between moor and mouth.
  Passage stair "the stair" is path between mouth and hall.
  Passage climb "the climb" is path between moor and pass.
  Passage descent "the way down" is path between pass and stones.
  Hazard bitter "The cold on the pass" means "Deal (1d4) cold damage to ally unless constitution save against (12).".
  Initially Assert unsheltered(pass, bitter).
  Company party "You" of 1 at moor. Initially Set quantity(party, gold) to 5. Initially Set quantity(party, rations) to 6.
  Person dead "the restless dead" at hall { Role "bones, and awake". Species wolf. Numbers 4. Level 4. Lair hall. }
  Person nell "Nell" at stones { Role "a soldier". Ancestry human. Calling warrior. Peaceable. }
  Initially Assert willing(nell, party). Initially Set hire(nell) to 4.
  Entity work: fact "At the old stones, Nell, a soldier, is looking for work.".
  Initially Assert established(work). Initially Assert knows(party, work). Initially Assert tellsWhere(work, nell, stones).
  Relation delved(group).
  Objective delve when not delved(party) toward hall "Go down into the barrow.".
  Goal false.`;
describe('someone to ask along, past a hill that is deadly by night', () => {
  it('is led to by day, and by night a camp is, the page still saying who and where', async () => {
    const t = await Tiny.start(country, { party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }],
      horizon: ['belongings', 'services', 'inhabitants', 'bonds'], follow: 'delve', unread: true });
    await t.play('To the top of the pass', 'To the moor', 'To the barrow\'s mouth', 'To the moor');
    const page = () => [t.gold.map(a => a.label), t.glance.continuance?.said];
    const said = expect.stringMatching(`${AimGrown.more} Nell, at the old stones, is looking for work.`);
    expect(page()).toEqual([['To the top of the pass'], said]);
    await t.play('Wait until dark');
    expect(page()).toEqual([[expect.stringMatching(/^Make camp/)], said]);
  }, 30000);
});
