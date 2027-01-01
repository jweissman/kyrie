import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { RowDepths } from '../../src/frame/row-depths';
import { FourAsks } from '../../src/presentation/four-asks';
import { Doable } from '../../src/presentation/doable';
import { QuestionTitle } from '../../src/presentation/question-title';
import { Services } from '../../src/record';
import { Runner } from '../../src/cli/runner';
import type { Frame } from '../../src/creation/protocol';

// One of the four asks at its press only the question its label says (OR-8201). A talk the offer fills the four with
// (one the glance does not lead for a word) is titled "Talk to Bran Ross", and had asked his question when pressed
// (FourAsks read the offer's reasons where the title read the glance's): in Oakhythe's taproom "Talk to Oswy Hart"
// asked about the antlers. A talk led for its question is called by it, and asks it (OR-2324).
const drover = (n: string) => `
  Person p${n.toLowerCase()} "${n} Ross" at house { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Entity f${n.toLowerCase()}: fact "${n} knows the road.".
  Topic t${n.toLowerCase()} with p${n.toLowerCase()} "Ask ${n} Ross about the road" when true once {
    Says "'The road goes on, says ${n}.'". On discuss { Assert knows(actor, f${n.toLowerCase()}). } }`;
const house = `
  Place house "the house" is room.
  Company party "You" of 1 at house.
  ${['Ada', 'Bran', 'Cai', 'Dai', 'Eli'].map(drover).join('\n')}
  Goal false.`;
describe('one of the four, pressed', () => {
  it('asks the question its label says, and only that', async () => {
    const t = await Tiny.start(house, { horizon: ['probing', 'inhabitants'], unread: true });
    await t.perform('wait');
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const q = MenuTree.question(framed, { kind: 'place', page: 0 })!.place!;
    const four = q.rows.slice(0, q.promoted).filter(r => r.opens === 'talk');
    expect(four.length).toBeGreaterThan(1);
    const asked = four.map(r => [q.depths?.[r.id]?.title ?? r.label,
      FourAsks.after(q.rows, r.command!)] as const);
    // Each that asks says so; each called only "Talk to …" asks nothing.
    for (const [title, word] of asked) { expect([title, !!word]).toEqual([title, !/^Talk to [\w ]+$/.test(title)]); }
    expect(asked.some(([, w]) => !w)).toBe(true);
    // Led for one word and holding another that came first, it is called by the one the aim waits on, and asks that
    // (blind run v3-13: "Ask Aiden after Payn Sallow", gold for the bell he was to be given, had said nothing).
    const talk = q.rows.find(r => r.label === 'Talk to Ada Ross')!, led = { choice: talk.id, command: talk.command!, for: 't__tada',
      label: talk.label, subject: 't__pada', why: 'named', facets: ['aimed'], tier: 0, whys: ['named'], marks: [],
      aspects: ['undertaking'], words: { t__tada: 'Ask Ada Ross about the road', t__old: 'Ask Ada Ross for news' },
      inside: [{ command: 't__old', aspects: [], whys: ['opened'] }, { command: 't__tada', aspects: ['undertaking'], whys: ['named'] }] };
    const acts = [led, ...t.glance.acts.filter(x => x.choice !== talk.id)];
    const glance = { ...t.glance, acts } as unknown as typeof t.glance;
    const asks = (offered: { rows: typeof q.rows }) => FourAsks.after(offered.rows, talk.command!);
    const led4 = MenuTree.question({ ...framed, leaf: { ...framed.leaf, glance } }, { kind: 'place', page: 0 })!.place!;
    const bound = { act: 't__tada(party,t__house)', command: 't__tada', of: 't__pada' };
    expect(asks(led4)).toEqual(bound);
    expect(Doable.one(glance, t.screen, talk.id, talk.command)).toMatchObject({ called: 'Ask Ada Ross about the road', asks: true });
    // Bound as it is offered, it is asked by whatever name the row goes by and wherever it is put (OR-8079): after a
    // row of the page's own (More ways…; test/bounty-lead: Piers Tolley's question, unasked), alone, on a later page.
    // An offer that never asked does not begin to for being titled by a question.
    const row = led4.rows.find(r => r.id === talk.id)!, other = led4.rows.find(r => r.id !== talk.id)!;
    for (const label of [row.label, 'Ask Ada Ross for news', 'Go up to Ada Ross']) {
      expect(asks({ rows: [other, { ...row, label, alone: label }] })).toEqual(bound);
    }
    expect(asks({ rows: [{ ...talk, asks: undefined, label: 'Ask Ada Ross about the road' }] as never })).toBeUndefined();
    // And the runner's rows say what they do.
    const r = new Runner(t.session), said = r.said();
    for (const o of said.offer.primary.filter(x => /#talk$/.test(x.id))) {
      expect([o.label, o.does?.startsWith('talk_to(')]).toEqual([o.label, /^Talk to [\w ]+$/.test(o.label)]);
    }
  });
  // OR-13385, the impatient presser's v3-11: "Ask Godwin Sallow to come with you", under the ground, and "Sell a silver
  // sanctus-bell", at the gate, had each opened a page whose first row was the same words, lit.
  it('is done at its press wherever the page puts it, a site\'s own page among them', async () => {
    const t = await Tiny.start(house, { horizon: ['probing', 'inhabitants'], unread: true });
    await t.perform('wait');
    const q = MenuTree.question(MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame), { kind: 'place', page: 0 })!.place!;
    // The page of a site stands none of its rows where the offer had them (promoted), and titles them as the four.
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const menu = MenuTree.opened(MenuTree.of(framed), []);
    const again = (promoted: number) => RowDepths.placed(framed, { ...q, promoted,
      rows: q.rows.map(({ asks: _asks, ...r }) => r) }, menu).rows.map(r => r.asks?.act);
    expect(again(0)).toEqual(again(q.promoted));
    expect(again(0)).toEqual(q.rows.map(r => r.asks?.act));
    expect(again(0).some(w => w)).toBe(true);
  });
  it('says that it is a talk, and what for, where what it is led for is done and not said', async () => {
    const t = await Tiny.start(`Place gate "the gate" is room.
      Company party "You" of 1 at gate.
      Kind crown_kind "a silver sanctus-bell" is gear worth 30 weighing 1 described "A small bell, for a hand.".
      Item crown "a silver sanctus-bell" is crown_kind at gate.
      Person trader "Ziven" at gate { Role "a trader". Ancestry human. Peaceable. Buys crown_kind for 20 coin. }
      Goal false.`, { horizon: ['services', 'belongings', 'inhabitants'], unread: true });
    await t.play('^Take$');
    // The talk led for the sale, as an aim held that waits on it leads there: led for itself, the sale is its own row
    // (OR-12946).
    const sale = t.glance.acts[0]!, talk = t.glance.offer!.primary.find(o => o.command === 'talk_to(t__trader)')!;
    const acts = [{ ...sale, choice: talk.choice, command: talk.command!, label: talk.label, for: sale.command! }];
    const glance = { ...t.glance, acts };
    const q = MenuTree.question(MenuTree.framed({ screen: t.screen, leaf: { ...t.leaf, glance } } as unknown as Frame), { kind: 'place', page: 0 })!.place!;
    const row = q.rows.find(r => r.command === 'talk_to(t__trader)')!;
    expect(q.depths![row.id]).toMatchObject({ title: 'Talk to Ziven, to sell a silver sanctus-bell', intent: 'Talk to Ziven',
      says: 'To sell a silver sanctus-bell' });
    expect(FourAsks.after(q.rows, row.command!)).toBeUndefined();
    // Whoever does the sale by the row says the sale (Row.needed: the runner).
    expect(Doable.one(glance, t.screen, row.id, row.command)).toMatchObject({ for: 'sell(t__crown,t__trader)', needed: true });
    expect(QuestionTitle.toward('Talk to Ziven', 'Sell a silver sanctus-bell to Ziven')).toBe('Talk to Ziven, to sell a silver sanctus-bell');
    expect(QuestionTitle.toward('Talk to Ziven', 'Sell the seven silver sanctus-bells from under the vault')).toBe('Talk to Ziven');
  });
  it('has none of them said by the rules, nor any other service of theirs left silent', async () => {
    const { actions } = (await Tiny.start(house, { horizon: ['services', 'belongings', 'people', 'roles'] }))
      .session.campaign.module;
    const silent = (a: (typeof actions)[number]) => !a.speaker && !a.addressee && !a.topic;
    const done = actions.filter(a => Services.done.has(a.id));
    expect(done.length).toBeGreaterThan(10);
    expect(done.filter(a => !silent(a)).map(a => a.id)).toEqual([]);
    const left = actions.filter(a => Services.names.has(a.id) && silent(a) && !Services.done.has(a.id));
    expect(left.map(a => a.id)).toEqual([]);
  });
});
