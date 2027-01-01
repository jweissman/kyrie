import { describe, expect, it } from 'bun:test';
import { ActPrice, type Price } from '../src/presentation/act-price';
import { ActSearch } from '../src/presentation/act-search';
import { Undertakings } from '../src/presentation/undertakings';
import { Tiny } from './support/tiny';

// The search back from what an aim wants (DR-704, OR-14208), which leads nobody yet: what it says of a page, as the
// place it first goes to and what is done there, or why it goes nowhere.
const said = (t: Tiny) => {
  const c = t.campaign, { step, first, price, stopped } = ActSearch.of(c, c.world.one('at', 'party')!, Undertakings.followed(c)!);
  return { to: first, ...step, price, stopped: stopped.map(s => s.kind) };
};
// A barrow of three rooms about its hall. more: what each page has besides.
const barrow = (more: string, dwellers = '') => `
  Place yard "the yard" is room outdoors.
  Place barrow "the barrow" is site.
  Place hall "the hall" is room within barrow indoors.
  Place near "the near cell" is room within barrow indoors.
  Place far "the far cell" is room within barrow indoors.
  Passage track "the track" is path between yard and hall taking 60 minutes.
  Passage one "the low door" is path between hall and near.
  Passage two "the long way" is path between hall and far taking 30 minutes.
  Relation rung(group). ${dwellers}
  Company party "You" of 1 at yard.
  ${more}
  Goal false.`;
const wolves = (room: string) => `Person pack "the pack" at ${room} { Role "wolves". Species wolf. Numbers 6. Level 5. Lair ${room}. }`;
const bell = (room: string) => `Action ring(actor: group, site: place) "Ring the bell" {
    Requires able(actor) and at(actor, site) and at(actor, ${room}) and not rung(actor). On success { Assert rung(actor). } }
  Objective hear when not rung(party) toward ${room} "Ring the bell in {${room}}.".`;
// Somebody to be told a thing, whose whereabouts nobody has said.
const reeve = (room: string) => `Relation told(group). Person reeve "the reeve" at ${room} { Role "the reeve". Ancestry human. Peaceable. }
  Action say(actor: group, site: place) "Tell the reeve" { Speaker reeve. Requires able(actor) and at(actor, site) and at(reeve, site).
    On success { Assert told(actor). } }`;
// Told of by the sound that they make, in the next room.
const heard = 'Initially Assert gives(pack, snd_breathing).';
const rules = ['needs', 'inhabitants', 'conflict'];
describe('the search back from an aim', () => {
  it('holds its prices in an order, and never weighs one against another', () => {
    const all: Price[] = [[0, 0, 0, 900], [0, 0, 1, 1], [0, 1, 0, 1], [1, 0, 0, 1]];
    for (const [i, a] of all.entries()) {
      for (const [j, b] of all.entries()) { expect(ActPrice.less(a, b)).toBe(i < j); }
    }
    expect(ActPrice.least(all.toReversed(), p => p)).toEqual([0, 0, 0, 900]);
  });
  it('goes to where the act is done by the way known, and there does it', async () => {
    const t = (await Tiny.start(barrow(bell('hall')), { horizon: rules })).follow('hear');
    expect(said(t)).toMatchObject({ to: 't__hall', at: 't__hall', act: 't__ring', stopped: [] });
    await t.perform('go(t__track,t__hall)');
    expect(said(t)).toMatchObject({ to: undefined, at: 't__hall', act: 't__ring', stopped: [] });
  });
  // DR-707: of a fight that nobody has told of it says nothing; heard, or warned of by whoever gave the aim, it does.
  it('says the step that would end the company, and that it would, only by what the company knows of it', async () => {
    const fear = async (aim: string, known = '') => {
      const t = (await Tiny.start(barrow(aim, `${wolves('far')} ${known}`), { horizon: rules })).follow('hear');
      await t.perform('go(t__track,t__hall)');
      const c = t.campaign, { price, stopped } = ActSearch.of(c, 't__hall', Undertakings.followed(c)!);
      return [price![0], stopped.at(-1)];
    };
    const deadly = { kind: 'deadly' as const, at: 't__far', band: 't__pack' };
    expect(await fear(bell('far'))).toEqual([0, undefined]);
    expect(await fear(bell('far'), heard)).toEqual([1, { ...deadly, by: 'heard' }]);
    const asked = bell('far').replace('when not rung', 'when asked(party) and not rung');
    const given = `Relation asked(group). Person reeve "the reeve" at yard { Role "the reeve". Ancestry human. } Initially Assert asked(party).
      Action ask(actor: group) "Ask the reeve of the bell" { Speaker reeve. Requires able(actor) and at(actor, yard).
        On success { Assert asked(party). } }`;
    expect(await fear(asked, given)).toEqual([1, { ...deadly, by: 'giver' }]);
  });
  it('goes the long way known before a nearer room that only may hold it, and round a fight by a room unseen', async () => {
    const known = (await Tiny.start(barrow(bell('far')), { horizon: rules })).follow('hear');
    await known.perform('go(t__track,t__hall)');
    expect(said(known)).toMatchObject({ to: 't__far', act: 't__ring', price: [0, 0, 0, 30] });
    const past = barrow(bell('far'), `${wolves('mid')} ${heard}`).replace('path between hall and far', 'path between mid and far')
      .replace('  Relation rung', `  Place mid "the long gallery" is room within barrow indoors.
  Passage three "the gallery door" is path between hall and mid.
  Relation rung`);
    const t = (await Tiny.start(past, { horizon: rules })).follow('hear');
    await t.perform('go(t__track,t__hall)');
    expect(said(t)).toMatchObject({ to: 't__near', hope: true });
  });
  it('goes to the place its author says before any room that may hold what is wanted', async () => {
    const t = (await Tiny.start(barrow(`Relation told(group). Objective back when not told(party) toward yard "Say so in {yard}.".`),
      { horizon: rules })).follow('back');
    await t.perform('go(t__track,t__hall)');
    expect(said(t)).toMatchObject({ to: 't__yard', act: 'go', price: [0, 0, 0, 60] });
  });
  // DR-707: what a shop keeps is known to whoever has stood in it, or at the foot of the way that wants it.
  it('buys what a way wants only once it is told who sells it', async () => {
    const t = (await Tiny.start(`Place town "Holm" is settlement. Place green "the green" is room within town outdoors.
      Place shop "the chandlery" is room within town indoors. Passage shop_door "the chandlery door" is door between green and shop.
      Place spire "the tower" is site. Place floor "the floor of the tower" is room within spire indoors.
      Place foot "the foot of the tower" is wilderness. Passage track "the track" is path between green and foot taking 30 minutes.
      Passage up "the broken stair" is steps between foot and floor needing climbing or rope.
      Person nest "Nest" at shop { Role "a chandler". Peaceable. Pronouns she. Sells rope for 2 coin from 3. }
      Initially Set quantity(party, gold) to 5. Company party "You" of 1 at green. Goal false.
      Objective climb when not been(party, floor) toward floor "Climb the tower.".`,
    { party: [{ name: 'Wenna', raceId: 'human', classId: 'fighter' }], horizon: ['belongings', 'services'] })).follow('climb');
    expect(said(t).thing).toBeUndefined();
    await t.perform('go(t__track,t__foot)');
    expect(said(t)).toMatchObject({ to: 't__green', at: 't__shop', thing: 'rope', seller: 't__nest' });
  });
  // The crowbar sent for to free a wheel in a room that nobody had been in, or said anything of.
  it('knows what opens a way from elsewhere, and what that wants, only once it has been where it stands', async () => {
    const t = (await Tiny.start(`Place town "Holm" is settlement. Place shop "the chandlery" is room within town indoors.
      Place tower "the tower" is site. Place floor "the floor" is room within tower indoors. Place loft "the loft" is room within tower indoors.
      Place works "the wheel-room" is room within tower indoors. Passage track "the track" is path between shop and floor taking 30 minutes.
      Passage up "the stair" is stair between floor and loft taking 5 minutes. Passage side "the side door" is path between floor and works.
      Thing water "the black water" on up { State standing blocking "Black water fills the stair.". State gone "The stair is dry.". }
      Thing wheel "the wheel" at works { State seized "The wheel is seized.". State turning "The wheel turns.".
        Change free "Lever the wheel free" from seized to turning needing crowbar. }
      Rule drained when state(wheel, turning) and state(water, standing) { Retract state(water, standing). Assert state(water, gone). }
      Person nest "Nest" at shop { Role "a chandler". Peaceable. Pronouns she. Sells crowbar for 2 coin from 3. }
      Initially Assert state(wheel, seized). Initially Assert state(water, standing). Initially Set quantity(party, gold) to 5.
      Company party "You" of 1 at shop. Goal false. Objective climb when not been(party, loft) toward loft "Climb to {loft}.".`,
    { party: [{ name: 'Wenna', raceId: 'human', classId: 'fighter' }], horizon: ['belongings', 'services', 'probing'] })).follow('climb');
    await t.perform('go(t__track,t__floor)');
    expect(said(t)).toMatchObject({ to: 't__works', hope: true });
    await t.perform('go(t__side,t__works)');
    expect(said(t)).toMatchObject({ to: 't__floor', at: 't__shop', thing: 'crowbar', seller: 't__nest' });
  });
  // The antechamber, its keeper in the next room: led back through the whole hold to look for a way round.
  it('asks for a hand where the fight that could end it is in the very place, whatever room is unseen', async () => {
    const t = (await Tiny.start(`Place holm "Holm" is settlement. Place green "the green" is room within holm outdoors.
      Place workings "the workings" is site. Place mouth "the adit mouth" is room within workings outdoors.
      Place hall "the troll's hall" is room within workings underground. Place shed "the shed" is room within workings indoors.
      Passage track "the track" is path between green and mouth taking 10 minutes. Passage arch "the arch" is path between mouth and hall.
      Passage shed_door "the shed door" is door between mouth and shed.
      Person hob "Hob" at green { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
      Person troll "the troll" at hall { Role "a troll". Species troll. Level 6. Lair hall. }
      Initially Assert willing(hob, party). Initially Set hire(hob) to 4. Initially Assert gives(troll, snd_breathing).
      Objective slay when not dead(troll) toward hall "Put down {troll} in {hall}.". Company party "You" of 1 at green. Goal false.`,
    { horizon: ['conflict', 'people', 'inhabitants'], party: [{ name: 'Alma', raceId: 'human', classId: 'warrior' }] })).follow('slay');
    t.journey.coin(10);
    await t.perform('go(t__track,t__mouth)');
    expect(said(t)).toMatchObject({ to: 't__green', act: 'hire', whom: 't__hob', stopped: ['deadly'] });
  });
  // Led back out of the tower and in again, turn about, with a way that nobody had found yet still before it.
  it('never goes back to where it went in by, for a room of the site it is in', async () => {
    const t = (await Tiny.start(barrow('Objective in when not been(party, far) toward hall "Go into the barrow.".').replace(
      'Passage two "the long way" is path between hall and far taking 30 minutes.',
      'Entity slot: fact "There is a slot.". Passage two "the slot" is path between near and far hidden until slot.')
      .replace('"the hall" is room within barrow indoors', '"the mouth of the barrow" is wilderness'),
    { horizon: rules })).follow('in');
    expect(said(t)).toMatchObject({ to: 't__hall', at: 't__hall' });
    for (const go of ['track,t__hall', 'one,t__near']) { await t.perform(`go(t__${go})`); }
    expect(said(t)).toMatchObject({ to: undefined, act: 'stand', stopped: ['unknown'] });
  });
  // The innkeeper of a town, nobody knew where, looked for down the mine that the company stood in.
  it('hopes for nobody in the rooms of a site that nothing says they are in', async () => {
    const t = (await Tiny.start(barrow(`${reeve('far')} Objective tell when not told(party) toward reeve "Tell {reeve}.".`),
    { horizon: rules })).follow('tell');
    await t.perform('go(t__track,t__hall)');
    expect(said(t)).toEqual({ to: undefined, price: undefined, stopped: ['unknown'] });
  });
  // The library told of, and a porch gone to for being as near as the dining room that is on the way to it.
  it('hopes toward where its author says before any nearer room unseen', async () => {
    const t = (await Tiny.start(barrow(`Place end "the end cell" is room within barrow indoors.
      Passage three "the last door" is path between far and end.
      ${reeve('end')} Objective tell when not told(party) toward end "Ask in {end}.".`),
    { horizon: rules })).follow('tell');
    await t.perform('go(t__track,t__hall)');
    expect(said(t)).toMatchObject({ to: 't__far', hope: true });
  });
  it('says what nothing known brings, and why', async () => {
    const t = (await Tiny.start(barrow(bell('far')).replace('Passage two "the long way" is path between hall and far taking 30 minutes.',
      'Entity slot: fact "There is a slot.". Passage two "the slot" is path between hall and far hidden until slot.'),
    { horizon: rules })).follow('hear');
    for (const go of ['track,t__hall', 'one,t__near', 'one,t__hall']) { await t.perform(`go(t__${go})`); }
    expect(said(t)).toMatchObject({ to: undefined, stopped: ['no way'] });
  });
});
