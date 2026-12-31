import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Wounded } from '../support/wounded';
import { LevelEarned } from '../support/level-earned';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { RowDepth } from '../../src/frame/row-depth';
import { TradeUse } from '../../src/frame/trade-use';
import { Runner } from '../../src/cli/runner';
import { Obligations, type Weighed } from '../../src/presentation/obligations';
import type { Candidate } from '../../src/presentation/promotion';
import type { Choice } from '../../src/presentation/choice-list';
import { Conditions } from '../../src/ports/conditions';
import type { Why } from '../../src/presentation/glance-types';
import type { Frame } from '../../src/creation/protocol';

// A company hungry or worn is met by a row of the page wherever the need can be met, which says the need in its label
// (OR-11311, DR-415: the owner on 25 December, "it's still not obvious how to eat or rest"). It had been told it was
// hungry, and "To Levan's store" and "Talk to Levan" stood among the ways and said nothing of his rations.
const town = (facts: string[]) => ['Place n "Oakhythe" is settlement.',
  'Place n_green "the green" is room within n outdoors.',
  'Place n_store "Levan\'s store" is room within n indoors.',
  'Passage n_store_door "the store door" is door between n_store and n_green.',
  'Place n_shrine "the shrine of Lugh" is room within n indoors.',
  'Passage n_shrine_door "the shrine door" is door between n_shrine and n_green.',
  'Place n_mill "the mill" is room within n indoors.',
  'Passage n_mill_door "the mill door" is door between n_mill and n_green.',
  'Place n_road "the road" is region outdoors.',
  'Passage n_out "the road out" is road between n_green and n_road taking 60 minutes.',
  'Person n_merchant "Levan" at n_store { Role "keeper of the store". Ancestry human. Peaceable. Sells rations for 2 coin from 6. }',
  'Person n_priest "Samwise" at n_shrine { Role "priestess". Ancestry human. Peaceable. Offers lodging "a pallet" for 1 coin. }',
  'Topic bell with n_priest "Ask Samwise about the bell" when true { Says "\'It rang once,\' says Samwise.". }',
  'Topic road with n_priest "Ask Samwise about the road" when true once { Says "\'And you?\' says Samwise.". }',
  'Topic told with n_priest "Tell Samwise" answering road when true { Says "\'Good,\' says Samwise.". }',
  'Topic untold with n_priest "Say you would rather not say" answering road when true { Says "\'No matter.\'". }',
  'Topic lamp with n_merchant "Ask Levan about the lamp" when true { Says "\'It burns,\' says Levan.". }',
  'Company party "You" of 1 at n_green.', 'Initially Set quantity(party, gold) to 10.', ...facts, 'Goal false.'].join('\n');
const weary = 'Initially Assert weary(party).';
const poor = 'Initially Set quantity(party, gold) to 0.';
const start = (...facts: string[]): Promise<Tiny> => Tiny.start(town(facts), { horizon: ['care', 'needs', 'services',
  'belongings', 'people'], party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] as never });
// Its meal due as it sets out, and nothing to eat (needs.kyr).
const hungry = async (...facts: string[]): Promise<Tiny> => {
  const t = await start(...facts, 'Rule due when nextMeal(party) == 72 once { Set nextMeal(party) to 0. }');
  await t.play('=11:00');
  expect(t.screen.expedition.hungry).toBe(true);
  return t;
};
const frame = (t: Tiny): Frame => MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame) as Frame;
// The page's rows, each in its title; and the first of what is said and had of someone.
const rows = (t: Tiny): string[] => {
  const place = MenuTree.question(frame(t), { kind: 'place' }).place!;
  expect(place.rows.length).toBeLessThanOrEqual(4);
  return place.rows.map(r => place.depths?.[r.id]?.title ?? r.label);
};
const had = (t: Tiny, who: RegExp) => MenuTree.question(frame(t), { kind: 'talk', page: 0,
  with: t.screen.people.find(p => who.test(p.id))!.id, trading: false }).talk!.rows[0]!;
const needs = /food|a bed|camp/;
// The question the page asks of the session, as its host asks it; and what it asks once one of its rows is pressed.
const asks = (t: Tiny) => QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf } as Frame);
const pressed = async (t: Tiny, command: string) => { asks(t); await t.perform(command); return asks(t); };

describe('what is had of someone who can heal', () => {
  // OR-11493: a page lists the conditions by their names, and the dead had been looked for by the id.
  const healing = { id: 'h', label: 'Take a dressing', command: 'h', does: 'take_healing' } as Choice;
  const care = (hp: number, conditions: string[]) => TradeUse.care({ party: [{ hp, maxHp: 10, conditions }],
    expedition: {} } as unknown as Parameters<typeof TradeUse.care>[0], [healing], { wanted: [] }).length;
  it('is healing for the hurt and the down, and none for the dead', () => {
    expect([care(2, []), care(0, ['Unconscious']), care(0, [Conditions.name('slain')]), care(9, [])]).toEqual([1, 1, 0, 0]);
  });
  // Led to Bask for a try at his prices, the company had it as the first row of his talk, over its own question.
  it('is never a try at their prices, whatever led the company to them: that is Trade\'s first row', () => {
    const [haggle, bed] = [TradeUse.haggle, 'take_bed']
      .map(does => ({ id: does, label: does, command: does, does } as Choice));
    expect(TradeUse.care({ party: [], expedition: {} } as unknown as Parameters<typeof TradeUse.care>[0],
      [haggle!, bed!], { led: [haggle!.command, bed!.command], wanted: [] })).toEqual([bed!]);
  });
});
describe('a need, answered on the page', () => {
  // OR-12486: s0's company had come home from the barrow with nothing to eat, and the gold led it out again.
  it('is the gold\'s first in a town, for a company that would go out hungry; and then the aim\'s way on', async () => {
    const t = await hungry('Relation walked(group).',
      'Objective walk when not walked(party) toward n_road "Go out on the road.".');
    await t.follow('walk');
    const gold = () => t.gold.map(a => a.label);
    expect(gold()).toEqual(['To Levan\'s store, for food']);
    expect(t.glance.need).toContain('You are hungry: eat before you go on.');
    // From a house across the town too, where the store is a walk and no door (s0's, at the innkeeper's).
    await t.play('^To the mill');
    expect(gold()).toEqual(['To Levan\'s store, for food']);
    await t.perform(t.gold[0]!.choice);
    // Bought at one press (Served, 28 December): the talk, its Trade and the ration's row, until then.
    expect(gold()).toEqual([expect.stringMatching(/^Buy one ration from Levan/)]);
    await t.perform(t.gold[0]!.command!);
    expect([gold(), t.screen.expedition.hungry]).toEqual([['To the green'], false]);
  });
  // An act the aim wants done here is no setting out, and stands.
  it('is not the gold\'s before what the aim wants done here', async () => {
    const t = await hungry('Relation rung(group).',
      'Action ring_it "Ring the bell" at n_green { On success { Assert rung(party). } }',
      'Objective ring when not rung(party) toward n_green "Ring the bell on the green.".');
    await t.follow('ring');
    expect(t.gold.map(a => a.label)).toEqual(['Ring the bell']);
  });
  // With no coin for it the aim's way on leads as before: the priest's supper wants an evening's work.
  it('is not the gold\'s where the company cannot pay for it', async () => {
    const t = await hungry(poor, 'Relation walked(group).',
      'Objective walk when not walked(party) toward n_road "Go out on the road.".');
    await t.follow('walk');
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/road/)]);
  });
  // OR-12489: told to lie down in the Lull's own way when evening came, and weary by two, s0's company was led to the
  // carver's for a bed, and woke past midnight with the valley shut on it for six days. A bed taken from one o'clock
  // on is slept in until seven the next morning, and one taken in the forenoon for eight hours: a night had been
  // reckoned at eight at any hour, and with the bell at ten a bed was led to at one and at two (OR-13924).
  it('is not the bed for a weary one whose aim waits for an hour that same day, sooner than it would wake', async () => {
    const t = await start(weary, 'Relation rung(group).', 'Initially Set quantity(party, rations) to 6.',
      'Action ring_it "Ring the bell" at n_green { Requires hour(clock) >= 22. On success { Assert rung(party). } }',
      'Objective ring when not rung(party) toward n_green "Ring the bell at ten tonight.".');
    await t.follow('ring');
    const led: Record<string, string[]> = {};
    for (const hour of ['08:00', '13:00', '15:00']) {
      await t.play(`=${hour}`);
      led[hour] = t.glance.acts.filter(a => a.want === 'bed').map(a => a.label);
    }
    expect(led).toEqual({ '08:00': [expect.stringMatching(/for a bed/)], '13:00': [], '15:00': [] });
    expect(t.glance.continuance?.said).toBe('Your aim waits until 10:00 p.m., 7 hours from now. '
      + 'Sleep now, and you would wake at 7:00 a.m. tomorrow, too late for it.');
    // Under half their hit points they are led to it all the same, and told what it costs.
    Wounded.company(t.campaign, () => 1);
    t.look(true);
    expect(t.gold.map(a => a.label)).toEqual([expect.stringMatching(/for a bed/)]);
    expect(t.glance.continuance?.said).toEndWith('From a bed you would wake at 7:00 a.m. tomorrow, too late for your aim.');
  });
  it('is food for a hungry company: the way to it, then the ration, eaten as it is bought', async () => {
    const t = await hungry();
    expect(t.glance.need).toEqual(['Hungry']);
    expect(rows(t)[0]).toBe('To Levan\'s store, for food');
    // The need is said once: no "you are hungry" beside "for food".
    expect(t.glance.acts.find(a => a.label === 'To Levan\'s store, for food')).not.toHaveProperty('note');
    await t.play('^To Levan\'s store');
    const [ration] = t.glance.acts;
    expect(ration!.label).toBe('Buy one ration from Levan · 2 coin');
    // Among many wares it is the act still, never the counter's own row for it ("A ration").
    expect(TradeUse.bought({ list: 'Buy' }, { id: 'r', label: 'A ration', tone: 'thing' }).label).toBe('Buy a ration');
    await t.perform(ration!.command!);
    expect(JSON.stringify(t.leaf)).toContain('You are no longer hungry.');
    expect(rows(t).filter(r => needs.test(r))).toEqual([]);
  });
  it('is a bed for a weary one, and a bed and supper for one that is both, had of its host', async () => {
    const t = await start(weary);
    expect(rows(t)[0]).toBe('To the shrine of Lugh, for a bed');
    const both = await hungry(weary);
    expect(rows(both)[0]).toBe('To the shrine of Lugh, for a bed and supper');
    expect(rows(both).filter(r => needs.test(r))).toHaveLength(1);
    await both.play('^To the shrine');
    expect(rows(both)[0]).toBe('Take a pallet · 1 coin');
    expect(had(both, /priest/).label).toBe('Take a pallet');
    await both.play('^Take a pallet');
    expect([both.screen.expedition.hungry, both.screen.expedition.weary]).toEqual([false, false]);
  });
  it('is the evening\'s work that is taken for a bed, where there is no coin for one', async () => {
    const t = await hungry(poor);
    expect(rows(t)[0]).toBe('To the shrine of Lugh, for food');
    await t.play('^To the shrine');
    expect(had(t, /priest/).label).toBe('Work for Samwise for your keep');
  });
  it('is among what is said to a host who has asked something of the company', async () => {
    const t = await hungry(poor);
    await t.play('^To the shrine');
    await t.play('^Ask Samwise about the road');
    const said = MenuTree.question(frame(t), { kind: 'talk', page: 0, with: t.screen.people.find(p => /priest/.test(p.id))!.id,
      trading: false }).talk!.rows.map(r => r.label);
    // Beside their two answers what the company needs of him, and one thing to ask: no turn to the rest while he waits
    // (OR-13406: it had been gone through a row at a time, four pages of it).
    expect(said).toEqual(['Tell', 'Say you would rather not say', 'Work for Samwise for your keep', 'Ask about the bell']);
  });
  it('is the act itself on the page and in the runner, called so, with its price', async () => {
    const t = await start(weary);
    await t.play('^To the shrine');
    // One row alike in both (OR-13283). It had been a talk on the page, and the runner's, done at one press, had the
    // talk's words and paid for the pallet (OR-9890): no row that says it is a talk pays.
    expect(rows(t)[0]).toBe('Take a pallet · 1 coin');
    const row = new Runner(t.session).said().offer.primary[0]!;
    expect(row.label).toMatch(/^Take a pallet · 1 coin/);
    expect(row.does).toMatch(/^take_lodging\(/);
  });
  // OR-13384: "Talk to Clovis about a bed", for a level earned, had asked what the shrine was short of as it opened,
  // and by day none of her talk's six pages had a bed on it: turned to, she was led for it no more.
  it('is what the talk opens on, by day and for a level earned as at night, and asks nothing else of them', async () => {
    const t = await start('Relation walked(group).', 'Entity short: fact "The shrine is short of lamp oil.".',
      'Topic lacks with n_priest "Ask Samwise what the shrine is short of" when true once { Says "\'Oil.\'".'
        + ' On discuss { Assert knows(actor, short). } }',
      'Objective ground when not walked(party) toward n_mill "Have the corn ground at the mill.".');
    LevelEarned.by(t.session.campaign);
    await t.look(true).follow('ground');
    await t.play('^To the shrine');
    expect(t.screen.expedition).toMatchObject({ daylight: 'day', weary: false, hungry: false });
    // Led for the bed itself since (OR-13283), and turned to all the same by whoever presses her own row (29 December).
    expect(rows(t)).toContain('Take a pallet · 1 coin');
    const talk = (await pressed(t, 'talk_to(t__n_priest)')).talk!;
    expect(talk.lines.filter(l => l.kind === 'you')).toEqual([]);
    expect(talk.rows[0]!.label).toBe('Take a pallet');
    // Nor is it the glance that keeps it there, for a talk that a row named the bed of: she may be led for no more.
    const after = frame(t.look(true)), { glance } = after.leaf, { conversation, focus } = t.session;
    const other = { ...after, leaf: { ...after.leaf, glance: { ...glance!, acts: glance!.acts.filter(a => a.subject !== 't__n_priest') } } };
    const labels = (c: typeof conversation) => MenuTree.question(other, focus, c).talk!.rows.map(r => r.label);
    const named = { ...conversation!, led: 'take_lodging(t__n_priest_lodging,t__n_priest)' };
    expect([labels(named)[0], labels(conversation).includes('Take a pallet')]).toEqual(['Take a pallet', false]);
  });
  it('is a camp in the open, and for a hungry company the way back to the town', async () => {
    const worn = await start(weary);
    await worn.play('>t__n_road');
    expect(rows(worn)[0]).toBe('Make camp and sleep');
    const t = await hungry();
    await t.play('>t__n_road');
    expect(rows(t)[0]).toBe('To the green, for food');
  });
  it('is said of no row while the company is neither', async () => {
    const t = await start();
    expect(rows(t).filter(r => needs.test(r))).toEqual([]);
    await t.play('^To Levan\'s store');
    expect(rows(t)).toContain('Talk to Levan');
  });
});
describe('a need among the four', () => {
  const row = (choice: string, whys: Why[], more: Partial<Candidate> = {}, marked = true): Weighed =>
    ({ c: { choice, label: choice, kind: 'act', whys, order: 0, marks: [], ...more }, whys, best: whys[0]!, marked });
  it('is owed a place after the aim\'s step and before a marked act, and one row meets it', () => {
    const four = [row('aim', ['named']), row('spoils', ['spoils']), row('sign', ['sign']), row('ask', ['asked'])];
    const inn = row('inn', ['night'], { need: true, kind: 'way' }, false), store = row('store', ['hungry'], { need: true }, false);
    const met = Obligations.meet(four, [...four, store, inn], { all: 4 });
    expect(met.four.map(x => x.c.choice)).toEqual(['aim', 'spoils', 'sign', 'store']);
    expect(met.conflict).toEqual([]);
    // A night with no want in it takes no marked act's place (DR-054).
    const night = row('inn', ['night'], { kind: 'way' }, false);
    expect(Obligations.meet(four, [...four, night], { all: 4 }).four).toEqual(four);
  });
  it('is kept in the words a phone has room for', () => {
    expect(RowDepth.intent('To the shrine of Lugh, for a bed')).toBe('To the shrine of Lugh, for a bed');
    expect(RowDepth.intent('To the loft over Finnan\'s house, for your own bed')).toBe('To the loft, for your own bed');
    expect(RowDepth.intent('Talk to the keeper of the travellers\' rest about a bed and supper'))
      .toBe('Ask about a bed and supper');
  });
});
