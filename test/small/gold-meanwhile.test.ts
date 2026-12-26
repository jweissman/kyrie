import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { DeepRooms } from '../../src/world/deep/deep-rooms';
import { AimGrown } from '../../src/presentation/aim-grown';

// Told that what the aim goes to is beyond the company as it stands, "more hands, or more seasoning, first", the page
// leads to the one or the other (OR-11106): s4's mage, the goblins in the adit beyond her, had gone forty moves about
// the woods with nothing led toward her aim, the empty carts at Myriil's house held all the while.
const country = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place smithy "the smithy" is room within town indoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place hall "the hall of bones" is room within barrow indoors.
  Passage smithy_door "the smithy door" is door between yard and smithy.
  Passage track "the track to the barrow" is path between yard and mouth.
  Passage stair "the stair" is path between mouth and hall.
  Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 5.
  Person smith "Osric" at smithy { Peaceable. }
  Person dead "the restless dead" at hall { Role "bones, and awake". Species wolf. Numbers 4. Level 4. Lair hall. }
  Relation delved(group). Relation heard(group).
  Objective delve when not delved(party) toward hall "Go down into the barrow.".
  Goal false.`;
const at = async (more = '') => {
  const t = (await Tiny.start(country.replace('Goal false.', `${more} Goal false.`), { party: [{ name: 'Tam',
    raceId: 'human', classId: 'warrior' }], horizon: ['services', 'needs', 'inhabitants', 'bonds', ...more.includes('looking') ? ['probing'] : []] })).follow('delve');
  await t.play('To the barrow\'s mouth');
  return t;
};
// Someone at the inn looking for work, never met, and the telling of it.
const told = `Place inn "the inn" is room within town indoors.
  Passage inn_door "the inn door" is door between yard and inn.
  Person nell "Nell" at inn { Role "a soldier". Ancestry human. Calling warrior. Peaceable. }
  Initially Assert willing(nell, party). Initially Set hire(nell) to 4.
  Entity work: fact "At the inn, Nell, a soldier, is looking for work.".
  Initially Assert established(work). Initially Assert knows(party, work). Initially Assert tellsWhere(work, nell, inn).`;
const ask = 'Objective ask when not heard(party) toward smithy "Ask at {smithy}.".';
const gold = (t: Tiny) => t.gold.map(a => a.label);
describe('an aim beyond the company as it stands', () => {
  it('leads home to the town, where hands and work are to be looked for, and nowhere from the town', async () => {
    const t = await at();
    expect(gold(t)).toEqual(['Enter Holm']);
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} Look for either at Holm.`);
    await t.play('To the yard');
    expect(gold(t)).toEqual([]);
  }, 30000);
  // Its own site first (OR-11621): in three led lives of twenty, its hands hired and still too few, an undertaking had
  // been set aside for work elsewhere with rooms of its site known of, open and never seen.
  const side = `Place robing "the robing-room" is room within barrow indoors.
    Place nook "the bone-nook" is room within barrow indoors.
    Passage arch "the low arch" is door between mouth and robing. Passage slot "the slot" is door between mouth and nook.`;
  // The dead met in their hall and left there: the aim waits.
  const met = async (more: string) => {
    const t = await at(more);
    await t.play('To the hall of bones');
    await t.play('To the barrow\'s mouth');
    return t;
  };
  it('leads to each room of its site known of and not yet seen, before other work, and to none again', async () => {
    const t = await met(`${side} ${ask}`), led: string[] = [];
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} There is more of the barrow to be seen first.`);
    for (let i = 0; i < 3; i++) { led.push(...gold(t)); await t.play(led.at(-1)!); }
    expect(led.toSorted()).toEqual(['To the barrow\'s mouth', 'To the bone-nook', 'To the robing-room']);
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
    await t.play('To the barrow\'s mouth');
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
  }, 30000);
  // Where the nearest way there goes past what is beyond it and another does not, that is all that is said: "Nothing
  // more of the barrow is open" had stood before it, each the other's denial (OR-11785, at the workings' spring).
  it('says of a room come to round what is beyond the company only that it is to be seen', async () => {
    const t = await met(`Place robing "the robing-room" is room within barrow indoors.
      Place crypt "the crypt" is room within barrow indoors.
      Passage arch "the low arch" is door between mouth and robing. Passage steps "the steps" is stair between hall and crypt.
      Passage drift "a drift" is path between robing and crypt taking 30 minutes. Relation emptied(group).
      Objective empty when not emptied(party) toward barrow "Go through the barrow.".`);
    await t.follow('empty').play('To the robing-room', 'To the barrow\'s mouth');
    expect(gold(t)).toEqual(['To the robing-room']);
    expect(t.glance.continuance?.said).toBe('There is more of the barrow to be seen first.');
  }, 30000);
  it('leads to no room past what is beyond the company, and to whoever would come before any', async () => {
    const past = `Place crypt "the crypt" is room within barrow indoors. Passage steps "the steps" is stair between hall and crypt.`;
    expect(gold(await met(`${past} ${ask}`))).toEqual(['Resolve to ask at the smithy']);
    expect(gold(await met(`${side} ${told}`))).toEqual(['Enter Holm']);
  }, 30000);
  it('leads to another aim held that has a step to take now, first of the four, and says so', async () => {
    const t = await at(ask);
    expect(t.glance.acts[0]?.label).toBe('Resolve to ask at the smithy');
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} There is other work in hand meanwhile.`);
    t.follow('ask');
    expect(gold(t)).toEqual(['Enter Holm']);
  }, 30000);
  // In the gallery of a barrow's halls the gold had led a life out to ask a question in the town, past a burst coffer
  // at its feet, and in again by the same rooms.
  it('leads to it only once what lies here to be had is had', async () => {
    const t = await at(['Objective ask when not heard(party) toward smithy "Ask at {smithy}.".',
      ...DeepRooms.coins('mouth', 9)].join('\n'));
    expect(gold(t)).toEqual([]);
    expect(t.glance.acts.filter(a => a.aspects.includes('payoff')).map(a => a.subject)).toEqual(['t__mouth_coins']);
    await t.perform('change_thing(t__mouth_coins_gather)');
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
  }, 30000);
  // Over a pot of coins at the head of an ore pass, s4's mage had been led down it feet first, to what lay in wait.
  it('has what lies here had before a way that asks a risk, and says where to look for hands over it', async () => {
    const t = await at(['Place pit "the pit" is room within barrow indoors.',
      'Passage pass "the ore pass" is path between mouth and pit one way.', ...DeepRooms.coins('mouth', 9)].join('\n'));
    await t.play('To the hall of bones');
    await t.play('To the barrow\'s mouth');
    const { acts, continuance } = t.glance;
    expect(acts[0]?.subject).toBe('t__mouth_coins');
    expect(acts.slice(0, -1).some(a => a.marks.some(m => !!m.ask))).toBe(false);
    expect(continuance?.said).toEndWith(`${AimGrown.more} Look for either at Holm.`);
  }, 30000);
  // Other work near before far (OR-11544): told at the barrow that it wants more hands, a company had been sent first
  // of all to ask after the Lull. The yard and all about it are in one hex here, a mill in the next, the map had.
  it('leads to work in this country before work that leads out of it, whichever was held first', async () => {
    const lands = country.replace('Place town "Holm" is settlement.', `Place region "the Fells" is region.
      Place t0 "the fell" is wilderness within region. Place t1 "the far fell" is wilderness within region.
      Place town "Holm" is settlement within region.
      Place farm "Farmill" is settlement within region. Place mill "the mill" is room within farm outdoors.
      Passage out "the town's end" is path between yard and t0. Passage over "the fell road" is path between t0 and t1.
      Passage up "the mill lane" is path between t1 and mill.`)
      .replace('is site', 'is site within region');
    const far = 'Objective mill when not heard(party) toward mill "Ask at {mill}.".';
    const led = async (more: string) => {
      const t = await Tiny.start(lands.replace('Goal false.', `${more} Goal false.`), { party: [{ name: 'Tam', raceId: 'human',
        classId: 'warrior' }], horizon: ['services', 'needs', 'inhabitants', 'bonds'], earned: true,
        chart: { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {}, places: { t0: 0, t1: 1, town: 0, barrow: 0, farm: 1 } } });
      return gold(await t.follow('delve').play('To the barrow\'s mouth').then(() => t));
    };
    expect(await led(`${far} ${ask}`)).toEqual(['Resolve to ask at the smithy']);
    expect(await led(far)).toEqual(['Resolve to ask at the mill']);
  }, 30000);
  // Told from the first who is looking for work and where (tellsWhere), the company is led to them before any other
  // work (OR-11544): fourteen led lives of twenty had set the undertaking they had chosen aside instead.
  it('leads to someone it was only told would come, before other work, and says who and where', async () => {
    const t = await at(`${told} ${ask}`);
    expect(gold(t)).toEqual(['Enter Holm']);
    expect(t.glance.continuance?.said).toEndWith(`${AimGrown.more} Nell, at the inn, is looking for work.`);
    await t.play('To the yard');
    expect(gold(t)).toEqual(['To the inn']);
    await t.play('To the inn');
    expect(gold(t)).toEqual(['Talk to Nell']);
    expect(t.campaign.following).toEqual({ id: 't__delve', chosen: true });
  }, 30000);
  it('knows nowhere to look for them once what it was told is so no longer', async () => {
    const t = await at(`${told} Initially Assert stale(work). ${ask}`);
    expect(gold(t)).toEqual(['Resolve to ask at the smithy']);
  }, 30000);
});
