import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Processes } from '../../src/process';

// What an aim waits on is read back act by act as far as that goes (ProcessWaits.chain, OR-11332): the supper wants
// the pot ready, the pot wants grain and fish in it, and those want them in hand. Read one act back, the supper at the
// Bell and Barrow had led nothing and said that what it waits on was still to be found, its makings carried.
type Told = { aim?: string; cook?: string; add?: string; more?: string };
const pot = ({ aim = 'not served(party)', cook = 'grainIn(actor) > 0 and fishIn(actor) > 0', add = 'holding(actor, trout)',
  more = '' }: Told = {}) => `
  Place town "Haddle" is settlement.
  Place square "the square" is room within town outdoors.
  Place kitchen "the kitchen" is room within town indoors.
  Place weir "the weir" is room within town outdoors.
  Passage door "the kitchen door" is door between square and kitchen.
  Passage bank "the bank path" is path between square and weir taking 10 minutes.
  Company party "You" of 1 at weir.
  Relation served(group). Relation potReady(group). Relation rung(place). Relation blessed(group). Relation sung(group).
  Measure grainIn(group). Measure fishIn(group).
  Kind barley "a sack of barley" is gear weighing 1. Kind trout "a fresh trout" is gear weighing 1.
  Kind eel "a smoked eel" is gear weighing 1.
  Query makings(who: group) means grainIn(who) > 0 and fishIn(who) > 0.
  Query supperOver() means served(party).
  Query fishFor(who: group) means holding(who, trout).
  Action whistle "Whistle" at kitchen { Requires true. Time 1. Result "Nothing answers.". }
  Action ring "Ring the kitchen bell" at kitchen { Requires not rung(kitchen). Time 1.
    On success { Assert rung(kitchen). } Result "It rings.". }
  Action add_barley "Put the barley in the pot" at kitchen {
    Requires holding(actor, barley) and grainIn(actor) == 0. Time 5 minutes.
    On success { Spend barley from actor. Set grainIn(actor) to 1. } Result "In it goes.". }
  Action add_trout "Put the trout in the pot" at kitchen {
    Requires ${add} and fishIn(actor) == 0. Time 5 minutes.
    On success { Spend trout from actor. Set fishIn(actor) to 1. } Result "In it goes.". }
  Action tip_out "Tip the pot out" at kitchen { Requires grainIn(actor) > 0 or fishIn(actor) > 0. Time 5 minutes.
    On success { Set grainIn(actor) to 0. Set fishIn(actor) to 0. } Result "Out it all goes.". }
  Action cook "Set the pot to cook" at kitchen { Requires ${cook} and not potReady(actor). Time 90 minutes.
    On success { Assert potReady(actor). } Result "It cooks.". }
  Action carry_out "Have the pot carried out" at kitchen { Requires potReady(actor) and not served(actor). Time 10 minutes.
    On success { Assert served(actor). } Result "Out it goes.". }
  ${more}
  Objective supper when ${aim} toward kitchen "The supper is to be served.".
  Goal false.`;
const sack = 'Item sack "a sack of barley" is barley at weir. ', fish = 'Item fish "a fresh trout" is trout at weir. ';
const start = async (told: Told = {}) =>
  (await Tiny.start(pot(told), { horizon: ['services', 'needs', 'probing', 'belongings'] })).follow('supper');
const take = (id: string) => `take_item(t__${id},t__member_party_1)`;
const gold = (t: Tiny) => t.gold.map(a => a.label);
const chain = (t: Tiny) => Processes.find(t.campaign, 't__supper')!.waitsOn.chain;
// Every row the page led with in gold, until it led with none.
const walked = async (t: Tiny, most = 12) => {
  const led: string[] = [];
  while (t.gold.length && led.length < most) { led.push(gold(t)[0]!); await t.perform(t.gold[0]!.command!); }
  return led;
};
const cooked = ['Put the barley in the pot', 'Put the trout in the pot', 'Set the pot to cook', 'Have the pot carried out'];
const whole = ['Look at a sack of barley', 'Look at a fresh trout', 'To the square', 'To the kitchen', ...cooked];

describe('an aim whose end is several acts away', () => {
  it('is led along the whole of it, from what lies to be picked up to the last act', async () => {
    const t = await start({ more: sack + fish });
    expect(await walked(t)).toEqual(whole);
    expect(t.world.test({ kind: 'call', name: 't__served', args: ['party'] })).toBe(true);
  }, 30000);
  it('and the same where its author gave a part of it a name', async () => {
    expect(await walked(await start({ more: sack + fish, aim: 'not supperOver()', cook: 'makings(actor)',
      add: 'fishFor(actor)' }))).toEqual(whole);
  }, 30000);
  it('sends nobody for what is in hand already', async () => {
    const t = await start({ more: sack + fish });
    for (const id of ['sack', 'fish']) { await t.perform(take(id)); }
    expect(await walked(t)).toEqual(whole.slice(2));
  }, 30000);
  it('goes back for what is wanted still, where the company saw it', async () => {
    const t = await start({ more: sack + fish });
    await t.perform(take('sack'));
    await t.play('^To the square', '^To the kitchen');
    expect(gold(t)).toEqual(['Put the barley in the pot']);
    await t.perform(t.gold[0]!.command!);
    expect(await walked(t)).toEqual(['To the weir', 'Look at a fresh trout', 'To the kitchen', ...cooked.slice(1)]);
  }, 30000);
  it('is led to a part of it again, once that is undone', async () => {
    const t = await start({ cook: 'fishIn(actor) > 0', more: `Item smoked "a smoked eel" is eel at weir. Action add_eel
      "Put the eel in the pot" at kitchen { Requires holding(actor, eel) and fishIn(actor) == 0. Time 5 minutes.
      On success { Set fishIn(actor) to 2. } }` });
    await t.perform(take('smoked'));
    await t.play('^To the square', '^To the kitchen', 'Put the eel in the pot');
    expect(gold(t)).toEqual(['Set the pot to cook']);
    await t.play('Tip the pot out');
    expect(gold(t)).toEqual(['Put the eel in the pot']);
  }, 30000);
});
describe('a part of it that is not to be had', () => {
  it('is named, and nothing is led toward the rest', async () => {
    const t = await start({ more: sack });
    await t.perform(take('sack'));
    await t.play('^To the square', '^To the kitchen');
    expect(gold(t)).toEqual([]);
    expect(t.glance.need).toEqual(['Your aim wants a fresh trout first, and you do not know where that is to be had.']);
  }, 30000);
  it('is any of what would do, where several would', async () => {
    const t = await start({ more: `${sack} Action add_eel "Put the eel in the pot" at kitchen {
      Requires holding(actor, eel) and fishIn(actor) == 0. Time 5 minutes. On success { Set fishIn(actor) to 2. } }` });
    await t.perform(take('sack'));
    expect(t.glance.continuance?.said)
      .toMatch(/^Your aim wants a (fresh trout or a smoked eel|smoked eel or a fresh trout) first/);
  }, 30000);
  it('is said to be out of reach where the company has seen it and no way goes there now', async () => {
    const t = await start({ more: `${sack} ${fish} Thing flood "the flood" on bank is scenery {
        State low "The path is dry.". State high blocking "The brook is over the path.". }
      Rule rises when at(party, kitchen) and state(flood, low) { Retract state(flood, low). Assert state(flood, high). }` });
    await t.perform(take('sack'));
    await t.play('^To the square', '^To the kitchen');
    expect(gold(t)).toEqual([]);
    expect(t.glance.need).toEqual(['Your aim wants a fresh trout first, and the way to the weir, where the company saw it, is shut.']);
  }, 30000);
});
describe('the reading of it', () => {
  const circle = `Action bless "Bless the pot" at kitchen { Requires sung(actor) and not blessed(actor).
      On success { Assert blessed(actor). } }
    Action sing "Sing over the pot" at kitchen { Requires blessed(actor) and not sung(actor).
      On success { Assert sung(actor). } }`;
  it('ends where two acts each want the other done first, and leads to neither', async () => {
    const t = await start({ cook: 'blessed(actor)', more: circle });
    await t.play('^To the square', '^To the kitchen');
    expect(gold(t)).toEqual([]);
    expect(chain(t)!.next(() => true)).toBeUndefined();
    // And goes round by another way, where there is one.
    const other = await start({ cook: 'blessed(actor)', more: `${circle}
      Action hum "Hum over the pot" at kitchen { Requires true. On success { Assert sung(actor). } }` });
    await other.play('^To the square', '^To the kitchen');
    expect(await walked(other)).toEqual(['Hum over the pot', 'Bless the pot', 'Set the pot to cook', 'Have the pot carried out']);
  }, 30000);
  it('is not made again for a change that nothing of it reads, and is for one that something does', async () => {
    const t = await start({ more: sack + fish });
    const was = chain(t);
    expect(was).toBeDefined();
    await t.play('^To the square', '^To the kitchen', 'Whistle', 'Ring the kitchen bell');
    expect(chain(t)).toBe(was!);
    await t.play('^To the square', '^To the weir');
    await t.perform(take('sack'));
    expect(chain(t)).not.toBe(was!);
  }, 30000);
  // The den in thorn's quarry is cleared by smoking the bear out with lamp oil, or by putting her down: she is gone to
  // as she is, and the gold no longer turned back up from the adit to buy oil (test/gold-into-the-dark).
  it('is of nothing, where the end may come of what befalls somebody', async () => {
    const den = `Relation cleared(group).
      Person bear "the bear" at kitchen { Role "a bear". Species bear. Level 3. Peaceable. }
      Rule bear_done when not able(bear) and not cleared(bear) { Assert cleared(bear). }
      Action smoke "Smoke the bear out" at kitchen { Requires holding(actor, trout). Time 1.
        On success { Spend trout from actor. Assert cleared(bear). } Result "She goes.". }`;
    const t = await start({ more: fish + den, aim: 'not cleared(bear)' });
    expect(chain(t)).toBeUndefined();
    expect(gold(t)).toEqual(['To the square']);
  }, 30000);
  it('is of nothing, where an act that would end the aim wants nothing first', async () => {
    const t = await start({ more: `Action bread "Serve bread" at kitchen { Requires true. On success { Assert served(actor). } }` });
    expect(chain(t)).toBeUndefined();
    await t.play('^To the square', '^To the kitchen');
    expect(gold(t)).toEqual(['Serve bread']);
  }, 30000);
});
