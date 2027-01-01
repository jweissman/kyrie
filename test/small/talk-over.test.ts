import { describe, expect, it } from 'bun:test';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import type { MenuNode, Told } from '../../src/frame/menu-tree';
import { FourWords } from '../../src/frame/four-words';
import type { Promoted } from '../../src/presentation/glance-types';
import { TalkQuestion } from '../../src/frame/talk-question';
import { WayOut } from '../../src/frame/way-out';

// To leave somebody is no act of its own (OR-13285): a talk is over with the last thing said in it, or with anything
// done that is not theirs. A page of it turns to the place's own rows, which does nothing, and where it has a row to
// spare it has the way on too.
const shop = (more = '') => `
  Place shop "the shop" is room indoors.
  Place lane "the lane" is room outdoors.
  Passage door "the door" is door between shop and lane.
  Company party "You" of 1 at shop.
  Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she. }
  Topic well with mabel "Ask Mabel about the well" when true once { Says "'Dry,' says Mabel.". }
  Entity crate: thing "the crate".
  Initially Assert at(crate, shop). Relation knocked(group).
  Action knock(actor: group, site: place) "Knock on the crate" at shop { On success { Assert knocked(actor). } Result "It is empty.". }
  ${more}
  Goal false.`;
const road = 'Topic road with mabel "Ask Mabel about the road" when true once { Says "\'Long,\' says Mabel.". }';
const third = 'Topic mill with mabel "Ask Mabel about the mill" when true once { Says "\'Shut,\' says Mabel.". }';
const more = (what: string) => `Topic ${what} with mabel "Ask Mabel about the ${what}" when true once { Says "'No,' says Mabel.". }`;
class Talk {
  static async with(more = '', horizon: string[] = []) {
    const t = await Tiny.start(shop(more), { horizon, unread: true });
    await t.perform('talk_to(party,t__mabel,t__shop)');
    return t;
  }
  static question(t: Tiny, page?: number) {
    const { focus, conversation } = t.session;
    return MenuTree.question({ screen: t.screen, leaf: t.leaf } as unknown as Told, page === undefined ? focus
      : { kind: 'talk', with: 't__mabel', page, trading: false }, conversation, t.campaign);
  }
  static rows(t: Tiny, page?: number): string[] { return this.question(t, page).talk!.rows.map(r => r.label); }
  static open(t: Tiny): boolean { return t.journey.holds('addressed', 'mabel', 'party'); }
}
describe('a talk is over', () => {
  // Her last answer is read under her face, with the way on from it and nothing of anybody else's (OR-13620): the place
  // had come with the answer, and the next row on its page was another's.
  it('with the last thing said in it, her page still up with her words and the way back', async () => {
    const t = await Talk.with();
    expect(Talk.open(t)).toBe(true);
    await t.perform('t__well');
    expect([Talk.open(t), t.session.focus.kind]).toEqual([false, 'talk']);
    const { rows, dismiss } = Talk.question(t).talk!;
    expect([rows.map(r => r.label), dismiss.command]).toEqual([['Knock on the crate', 'Ask again…'], 'focus:place']);
    await t.session.command({ key: 'focus:place' });
    expect(t.session.focus.kind).toBe('place');
    expect(t.leaf.exchange?.lines.map(l => l.text).join(' ')).toContain('Dry');
  });
  it('with anything done that is not hers, and not with what is refused', async () => {
    const t = await Talk.with(road);
    await t.perform('t__well');
    expect([Talk.open(t), t.session.focus.kind]).toEqual([true, 'talk']);
    expect(await t.perform('go(t__door,t__nowhere)').then(() => 'done', () => 'refused')).toBe('refused');
    expect([Talk.open(t), t.session.focus.kind]).toEqual([true, 'talk']);
    await t.play('Knock on the crate');
    expect([Talk.open(t), t.session.focus.kind]).toEqual([false, 'place']);
  });
  it('from the same world however it is done again', async () => {
    const play = async () => { const t = await Talk.with(road); await t.play('Knock on the crate'); return t.campaign.world.key; };
    expect(await play()).toBe(await play());
  });
});
describe('somebody asked again, the talk over', () => {
  it('answers, and takes it as no new greeting within the hour', async () => {
    const t = await Talk.with(road);
    await t.play('Knock on the crate');
    await t.perform('t__well');
    expect(t.campaign.history.at(-1)!.voiced!.map(v => v.kind)).toEqual(['answer']);
  });
});
describe('the rows of a talk', () => {
  it('turn to the place on every page, and lead on from her where one has a row to spare', async () => {
    const out = `${road} Objective out when not been(party, lane) toward lane "Go out to the lane.".`;
    const two = (await Talk.with(out)).follow('out'), three = await Talk.with(`${road} ${third}`);
    const away = TalkQuestion.away.label, asked = Talk.question(two).talk!, on = asked.onward!;
    // Where nothing said in it bears on the aim followed, the gold is on the way on while it lasts (OR-7914).
    expect(asked.rows.map(r => (asked.marks[r.id] ?? []).some(m => m.witnesses.some(w =>
      w.aspects.includes('undertaking'))))).toEqual([false, false, true]);
    expect(Talk.rows(two)).toEqual(['Ask about the well', 'Ask about the road', on.label]);
    expect(Talk.rows(three)).toEqual(['Ask about the well', 'Ask about the road', 'Ask about the mill', 'Knock on the crate']);
    const five = await Talk.with(`${road} ${third} ${more('fair')} ${more('ford')}`);
    expect([0, 1].map(p => Talk.rows(five, p).at(-1))).toEqual(['Something else…', 'Something else…']);
    expect(Talk.rows(five)).toHaveLength(4);
    // What it is left by is offered on every page, and is a row of none of them (DR-332).
    const pages = [Talk.question(two), Talk.question(five), Talk.question(five, 1)].map(q => q.talk!);
    expect(pages.map(q => [WayOut.of({ talk: q })?.label, q.rows.some(r => r.label === away)]))
      .toEqual([[away, false], [away, false], [away, false]]);
    // The turn does nothing: she is addressed still, and the way on is the row the place's page lights.
    const done = two.campaign.history.length;
    await two.session.command({ key: 'focus:place' });
    expect([two.session.focus.kind, Talk.open(two), two.campaign.history.length]).toEqual(['place', true, done]);
    two.look();
    expect(Talk.question(two).place!.rows.map(r => r.command)).toContain(on.command);
  });
  // Somebody else's talk among what is said to her had read as one more thing to say (the owner, 29 December: "I can
  // select an option and suddenly I'm talking to someone else"; OR-13617).
  it('are never a talk with somebody else, whom the place\'s own page leads to', async () => {
    const t = await Tiny.start(shop(`${road} Person osric "Osric" at shop { Role "a carter". Peaceable. Pronouns he. }
      Topic sold with osric "Ask Osric about the cart" when true once { Says "'Sold,' says Osric.". }
      Topic horse with osric "Ask Osric about the horse" when true once { Says "'Lame,' says Osric.". }
      Relation asked(group). Objective cart when not asked(party) toward osric "Ask Osric about the cart.".`), { follow: 'cart', unread: true });
    await t.perform('talk_to(party,t__mabel,t__shop)');
    const { onward, rows } = Talk.question(t).talk!;
    expect([onward, rows.filter(r => /Osric/.test(r.label))]).toEqual([undefined, []]);
    await t.session.command({ key: 'focus:place' });
    t.look();
    const { lit, rows: here } = Talk.question(t).place!;
    expect(here.find(r => r.id === lit)?.label).toMatch(/Osric/);
  });
  it('are turned to again by one row, on the page as in the engine, though one question is left', async () => {
    const t = await Talk.with();
    await t.session.command({ key: 'focus:place' });
    // Led for that question, as somebody is who might come along (the census's ranger, with Beiro at the stair).
    const { leaf, screen, question } = Glanced.of(t.session).frame(), led = { choice: 't__mabel#talk', command: 't__well' };
    const at = { glance: leaf.glance!, screen, menu: MenuTree.opened(question!.resting! as MenuNode, []) };
    expect(FourWords.taken(at, led as Promoted)).toMatchObject({ id: led.choice, command: 'focus:talk:t__mabel' });
  });
  it('are never the leave where there is anything to say, though she waits on an answer', async () => {
    const t = await Talk.with(`${road} Initially Assert asks(mabel, party).`), asked = Talk.question(t).talk!;
    expect([asked.rows.length > 0, asked.dismiss.label, WayOut.of({ talk: asked })])
      .toEqual([true, 'Take your leave', asked.dismiss]);
    await t.perform('t__well');
    expect(Talk.open(t)).toBe(true);
    await t.perform('take_leave(t__mabel)');
    expect([Talk.open(t), t.session.focus.kind]).toEqual([false, 'place']);
  });
});
// What somebody had kept for the end of a talk is told as the talk ends, however it does (word.kyrt's rumours): a
// storekeeper's had been heard by taking leave of her alone.
const news = (id: string) => `Entity ${id}: fact "${id}".
  Observe ${id}_heard near mabel as hearsay when acquainted(mabel, party) and not addressed(mabel, party) and not knows(party, ${id}) "{mabel} has news for you: 'It is ${id}.'" teaches ${id}.`;
describe('what is said as a talk ends', () => {
  const heard = (t: Tiny) => (t.campaign.history.at(-1)!.perceptions ?? []).filter(p => /_heard$/.test(p.id))
    .map(p => p.text);
  it('is one thing she had kept, told as the company goes or where it stays, and once', async () => {
    const t = await Talk.with(`${road} ${news('hail')} ${news('sleet')}`);
    expect(heard(t)).toEqual([]);
    await t.perform('go(t__door,t__lane)');
    expect(heard(t)).toEqual(["As you go, Mabel has news for you: 'It is hail.'"]);
    expect([t.journey.holds('knows', 'party', 'hail'), t.journey.holds('knows', 'party', 'sleet')]).toEqual([true, false]);
    const told = t.leaf.exchange!.lines.map(l => l.text);
    expect(told.findIndex(l => l.includes('As you go'))).toBe(told.length - 1);
    // One an act: with somebody's news where the company comes to, hers keeps till it is with her again.
    const ned = `Person ned "Ned" at lane { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
      Initially Assert acquainted(ned, party).`;
    const between = await Talk.with(`${road} ${news('hail')} ${ned} ${news('sleet').replaceAll('mabel', 'ned')}`);
    await between.perform('go(t__door,t__lane)');
    expect(heard(between)).toEqual(["Ned has news for you: 'It is sleet.'"]);
    await between.perform('go(t__door,t__shop)');
    expect(heard(between)).toEqual(["Mabel has news for you: 'It is hail.'"]);
    const stays = await Talk.with(`${road} ${news('hail')}`);
    await stays.play('Knock on the crate');
    expect(heard(stays)).toEqual(["Mabel has news for you: 'It is hail.'"]);
    await stays.perform('talk_to(party,t__mabel,t__shop)');
    await stays.play('Knock on the crate');
    expect(heard(stays)).toEqual([]);
    // After what the act came to, a wait's hour too.
    const waits = await Talk.with(`${road} ${news('hail')}`);
    await waits.perform(waits.campaign.offered().find(o => o.schema === 'wait')!.id);
    expect(waits.leaf.exchange!.lines.map(l => l.text.includes('news for you'))).toEqual([false, true]);
  });
  it('is a farewell her author gave her, once her talk is over, and nothing of anybody else\'s', async () => {
    const said = (t: Tiny) => (t.campaign.history.at(-1)!.voiced ?? []).filter(v => v.kind === 'farewell').map(v => v.text);
    const own = async (step: (t: Tiny) => Promise<unknown>, more = road) => {
      const t = await Talk.with(more); await step(t); return said(t);
    };
    const mabel = `${road} Person oswy "Oswy" at shop { Role "a carter". Ancestry human. Peaceable. Pronouns he.
      Farewell "'Mind the step,' says Oswy.". }
      Topic cart with oswy "Ask Oswy about the cart" when true once { Says "'Broken,' says Oswy.". }`;
    const oswy = async (t: Tiny) => { await t.play('Talk to Oswy'); };
    for (const step of ['Ask Oswy about the cart', 'Knock on the crate', '>t__lane']) {
      expect(await own(async t => { await oswy(t); await t.play(step); }, mabel)).toEqual(["'Mind the step,' says Oswy."]);
    }
    expect(await own(t => t.play('Knock on the crate'))).toEqual([]);
  });
});
describe('a walk that takes leave', () => {
  it('goes on where the talk is over already, and fails of anybody it was not with', async () => {
    const t = await Talk.with();
    await t.play('Ask Mabel about the well', '^Take your leave');
    expect(t.journey.taken.map(x => x.label)).toEqual(['Ask Mabel about the well']);
    expect(await t.play('Take your leave').then(() => 'passed', () => 'failed')).toBe('failed');
    await t.perform('talk_to(party,t__mabel,t__shop)');
    await t.play('Knock on the crate');
    expect(await t.play('Oswy: Take your leave').then(() => 'passed', () => 'failed')).toBe('failed');
    await t.play('Mabel: Take your leave');
  });
});
