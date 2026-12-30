import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { TrustCensus } from './support/trust-census';
import { AimGrown } from '../src/presentation/aim-grown';

// An aim set aside because it waited on more hands or more seasoning keeps what it waited on, and is come back to when
// that is so no longer (OR-11543): three led lives of fourteen had come back to the undertaking they chose, one of them
// with its friend beside it for seventy moves.
const country = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place smithy "the smithy" is room within town indoors.
  Place loft "the smithy's loft" is room within town indoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place hall "the hall of bones" is room within barrow indoors.
  Place pit "a pit in the hills" is room outdoors.
  Passage smithy_door "the smithy door" is door between yard and smithy.
  Passage ladder "the ladder" is stair between smithy and loft.
  Passage track "the track to the barrow" is path between yard and mouth.
  Passage stair "the stair" is path between mouth and hall.
  Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 5.
  Person nell "Nell" at smithy { Role "a soldier". Ancestry human. Calling warrior. Level 5. Peaceable. }
  Initially Set hire(nell) to 4.
  Topic along with nell "Ask {nell} along" when true once { Says "'Gladly,' says {nell}.". On discuss { Assert willing(nell, actor). } }
  Person wat "Wat" at smithy { Role "a smith". Ancestry human. Peaceable. }
  Topic board with wat "Ask {wat} what work is chalked on his board" when not told(actor) { Says "'None today,' says {wat}.".
    On discuss { Assert told(actor). } }
  Person dead "the restless dead" at hall { Role "bones, and awake". Species wolf. Numbers 2. Level 2. Lair hall. }
  Relation delved(group). Relation heard(group). Relation told(group).
  Action inquire(actor: group, site: place) "Ask in the loft" {
    Requires able(actor) and at(actor, site) and at(actor, loft) and not heard(actor). On success { Assert heard(actor). } }
  Action ring(actor: group, site: place) "Ring the smith's bell over them" {
    Requires able(actor) and at(actor, site) and at(actor, smithy) and at(dead, hall).
    On success { Retract at(dead, hall). Assert at(dead, pit). } }
  Objective delve when not delved(party) toward hall "Go down into the barrow.".
  Objective ask when not heard(party) toward loft "Ask in {loft}.".
  Objective work when not told(party) toward wat "Ask {wat} what work is chalked on his board.".
  Goal false.`;
// A job to be asked for, and what it asks.
const errand = `
  Relation sent(group).
  Topic chore_ask with wat "Ask {wat} for an errand" when not sent(actor) { Says "'Look in the loft,' says {wat}.".
    On discuss { Assert sent(actor). } }
  Objective chore_work_aim when not sent(party) toward wat "Ask {wat} for an errand.".
  Objective chore_aim when sent(party) and not heard(party) toward loft "Ask in {loft} for {wat}.".
  Goal false.`;
const start = (more = '  Goal false.', of = country) => Tiny.start(of.replace('  Goal false.', more), { party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }],
  horizon: ['services', 'needs', 'inhabitants', 'bonds'] });
const gold = (t: Tiny) => t.gold.map(a => a.label), again = 'Resolve to go down into the barrow';
const waiting = async (more?: string, of?: string) => {
  const t = (await start(more, of)).follow('delve');
  await t.play('To the barrow\'s mouth');
  expect(t.glance.continuance?.said).toContain(AimGrown.more);
  t.follow('ask');
  await t.play('To the yard', 'To the smithy');
  return t;
};
describe('an aim set aside because it waited', () => {
  it('is taken up again first once someone has come along, by the player\'s own press, and the page says why', async () => {
    const t = await waiting();
    expect(gold(t)).toEqual(['To the smithy\'s loft']);
    await t.play('Ask Nell along');
    await t.perform('recruit(t__nell)');
    expect(t.glance.acts.map(a => a.label).slice(0, 2)).toEqual([again, 'To the smithy\'s loft']);
    expect(gold(t)).toEqual([again]);
    expect(t.glance.continuance?.said).toBe('There are two of you now: the barrow can be tried again.');
    expect(t.campaign.following?.id).toBe('t__ask');
    t.follow('delve');
    expect([t.campaign.following, gold(t)]).toEqual([{ id: 't__delve', chosen: true, aside: ['t__ask'] }, ['To the yard']]);
  }, 30000);
  // One gold on the page: whoever the aim taken up meanwhile is to be asked of had stayed gold beside it, and what
  // their talk opened onto (World › The second expedition: Finnan, for the work chalked on his board).
  it('is the only gold, though whoever the one taken up meanwhile is to be asked of stands here', async () => {
    const t = await waiting();
    t.follow('work');
    expect(gold(t)).toEqual(['Talk to Wat']);
    await t.play('Ask Nell along');
    await t.perform('recruit(t__nell)');
    expect(gold(t)).toEqual([again]);
    expect(TrustCensus.of(t.session, 'joined')).toEqual([]);
  }, 30000);
  // Three led jobs of s4's warrior, taken from the board with the workings open again to the three of them, had each
  // been led past for the workings (OR-11789).
  it('is offered first no more once another is taken up in its place, and is gone back to when that is done', async () => {
    const t = await waiting();
    await t.play('Ask Nell along');
    await t.perform('recruit(t__nell)');
    expect(gold(t)).toEqual([again]);
    t.follow('work');
    expect(gold(t)).toEqual(['Talk to Wat']);
    await t.play('Talk to Wat', 'Ask Wat what work is chalked on his board');
    expect([t.campaign.following?.id, gold(t)]).toEqual(['t__ask', ['To the smithy\'s loft']]);
    await t.play('To the smithy\'s loft', 'Ask in the loft');
    expect(t.campaign.following?.id).toBe('t__delve');
  }, 30000);
  it('is offered first no more once a job is asked for in its place', async () => {
    const t = await waiting(errand);
    t.follow('chore_work_aim');
    await t.play('Ask Nell along');
    await t.perform('recruit(t__nell)');
    expect(gold(t)).toEqual([again]);
    await t.play('Ask Wat for an errand');
    expect([t.campaign.following?.id, gold(t)]).toEqual(['t__chore_aim', ['To the smithy\'s loft']]);
  }, 30000);
  it('is offered when what held it is gone, as well, and says that', async () => {
    const t = await waiting();
    await t.play('Ring the smith\'s bell over them');
    expect(gold(t)).toEqual([again]);
    expect(t.glance.continuance?.said).toBe('The hall of bones is open to you as you are: the barrow can be tried again.');
  }, 30000);
  // The gate-hall's eels felled, what stood past them at the foot of the stair had kept the search for a sister set
  // aside all the way to her, and an errand never taken on was led in its place (OR-13684).
  it('is gone back to once what held it is gone, though something further in would hold it yet', async () => {
    const t = (await start(undefined, country.replace(/ *Objective work .*\n/, '').replace('  Passage smithy_door', `
      Place vault "the vault" is room within barrow indoors.
      Place foot "the foot of the deep stair" is room within barrow indoors.
      Passage deep "the deep stair" is path between hall and foot. Passage arch "the arch" is path between foot and vault.
      Person king "the barrow king" at foot { Role "a king, and awake". Species wolf. Numbers 6. Level 5. Lair foot. }
      Initially Assert been(party, hall). Initially Assert been(party, foot).
      Passage smithy_door`).replace('toward hall "Go', 'toward vault "Go'))).follow('delve').follow('ask');
    expect(t.campaign.following?.waited?.t__delve?.room).toBe('t__hall');
    await t.play('To the smithy');
    await t.play('Ring the smith\'s bell over them', 'To the smithy\'s loft', 'Ask in the loft');
    await t.play('To the smithy');
    expect(t.campaign.following?.id).toBe('t__delve');
    expect([t.glance.continuance?.said, gold(t)]).toEqual(['Before you go in alone, ask Nell, at the smithy, to go with you.',
      ['Talk to Nell']]);
  }, 30000);
  // OR-12489: shut in the Lull's dark, s0's warrior was led to take up a barrow a country off, and told, once he had,
  // that there was no way there from here.
  it('is not offered while no way leads there from here, and is once one does', async () => {
    const t = await waiting(`Relation drowned(place).
      Action ebb(actor: group, site: place) "Wait for the ebb" { Requires able(actor) and at(actor, site) and drowned(mouth).
        On success { Retract drowned(mouth). } }
      Goal false.`, country.replace('between yard and mouth.', 'between yard and mouth opening when not drowned(mouth) "The track is under water.".')
      .replace('Retract at(dead, hall).', 'Assert drowned(mouth). Retract at(dead, hall).'));
    await t.play('Ring the smith\'s bell over them');
    expect(gold(t)).toEqual(['To the smithy\'s loft']);
    await t.play('Wait for the ebb');
    expect(gold(t)).toEqual([again]);
  }, 30000);
  // Asked of where the page said that it waits, never of where the company stands: in a town's taproom the barrow's
  // crown had seemed to wait on nothing.
  it('is not gone back to while it waits, when the one taken up meanwhile is done, and is kept for when it does not', async () => {
    // With no other work held, which the way back to the smithy would take up (HeldWay).
    const t = await waiting(undefined, country.replace(/ *Objective work .*\n/, ''));
    await t.play('To the smithy\'s loft');
    expect(t.campaign.following?.id).toBe('t__ask');
    await t.play('Ask in the loft');
    expect(t.campaign.following).toBeUndefined();
    await t.play('To the smithy', 'Ask Nell along');
    expect(t.campaign.following).toBeUndefined();
    await t.perform('recruit(t__nell)');
    expect(t.campaign.following).toEqual({ id: 't__delve', chosen: true });
  }, 30000);
});
