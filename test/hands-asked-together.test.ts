import { describe, expect, it, spyOn } from 'bun:test';
import { Outmatched } from '../src/presentation/outmatched';
import { Tiny } from './support/tiny';

// More hands wanted for what is left of a place gone into and come out of (HandsSought.more, OR-13448). One was
// taken on in the town, and the next asked only at the same foe: kite's thief went home from Palelake's pillared hall
// for one, back to its hounds, and home again for another who had been in the taproom the first time.
const country = `
  Place holm "Holm" is settlement.
  Place green "the green" is room within holm outdoors.
  Place mill "the mill" is room within holm indoors.
  Place lake "Palelake" is room outdoors.
  Place workings "the workings" is site.
  Place adit "the adit" is room within workings.
  Place hall "the hall" is room within workings.
  Place deep "the deep level" is room within workings.
  Passage lane "the lane" is path between green and lake taking 10 minutes.
  Passage mill_door "the mill door" is door between green and mill.
  Passage way_in "the way in" is path between lake and adit.
  Passage arch "the arch" is path between adit and hall.
  Passage winze "the winze" is path between hall and deep.
  Person hob "Hob" at green { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Person una "Una" at mill { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns she. }
  Person bram "Bram" at green { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Person wolves "the wolves" at hall { Role "wolves". Species wolf. Numbers 3. Level 1. Temperament territorial. Lair hall. }
  Initially Assert willing(hob, party). Initially Set hire(hob) to 4.
  Initially Assert willing(una, party). Initially Set hire(una) to 4.
  Initially Assert willing(bram, party). Initially Set hire(bram) to 90. Initially Set quantity(party, gold) to 14.
  Objective delve when not been(party, deep) "Go down under {lake} to its deep level.".
  Company party "You" of 1 at mill.
  Goal false.`;
const led = (t: Tiny) => [...t.gold.map(a => a.label), t.glance.continuance?.said];
const past = (what: string) => `What is left of the workings lies past ${what}: more hands, or more seasoning, first.`;
const setOut = async () => (await Tiny.start(country, { horizon: ['conflict', 'belongings', 'inhabitants', 'bonds', 'services'],
  party: [{ name: 'Alma', raceId: 'human', classId: 'warrior' }] })).follow('delve');
describe('more hands wanted for a place come out of', () => {
  it('are asked one after another in the town, before the company sets out again', async () => {
    const t = await setOut();
    // Everyone in the town met, the wolves heard from the adit, and home again.
    for (const s of ['mill_door,t__green', 'lane,t__lake', 'way_in,t__adit', 'way_in,t__lake',
      'lane,t__green']) { await t.perform(`go(t__${s})`); }
    expect(led(t)).toEqual(['Talk to Hob', `${past('more than you can take as you stand')} Hob might come along.`]);
    // The two of them would likely win, and one could fall. Bram, beside them, asks more than they have.
    await t.perform('recruit(party,t__hob,t__green)');
    const two = past('a fight you may not come out of');
    expect(led(t)).toEqual(['To the mill', `${two} Una, at the mill, is looking for work.`]);
    await t.perform('go(t__mill_door,t__mill)');
    expect(led(t)).toEqual(['Talk to Una', `${two} Una might come along.`]);
    await t.perform('recruit(party,t__una,t__mill)');
    expect(led(t)).toEqual(['To the green', undefined]);
  }, 60000);
  // Who would come is a search of all the company knows, with a journey planned to each: two and a half a turn on the
  // golden walk, for a company that had been in no site yet (OR-13525).
  it('are looked for only once such a place has been gone into', async () => {
    const t = await setOut();
    for (const act of ['go(t__mill_door,t__green)', 'recruit(party,t__hob,t__green)']) { await t.perform(act); }
    const sought = spyOn(Outmatched, 'hand');
    try {
      await t.perform('go(t__mill_door,t__mill)');
      expect([led(t).length > 0, sought.mock.calls.length]).toEqual([true, 0]);
    } finally { sought.mockRestore(); }
  }, 60000);
});
