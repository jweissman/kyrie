import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { RowDepth } from '../../src/frame/row-depth';
import { RowDepths } from '../../src/frame/row-depths';
import { MenuTree } from '../../src/frame/menu-tree';
import { MenuModel } from '../../src/frame/menu-model';
import { TerminalDepths } from '../../src/cli/terminal-depths';
import type { Frame } from '../../src/creation/protocol';
import type { ReaderApp } from '../../web/reader/reader-app';
import { GlanceStage } from '../../web/reader/stage/glance';
import type { Listed, Offered } from '../../src/cli/terminal';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Act } from '../../web/reader/stage/act';
import { TalkStage } from '../../web/reader/stage/talk-stage';

// A row's three depths (the owner, 28 November, OR-2223; doc/design/direction-2026-11-28-spectrum.md): every row the
// engine's question asks carries its intent (short enough for one of the four on a phone), its title (its full words,
// the four's the engine's words for them, as the page draws them) and, where it bears an Atlas colour, its why (the
// grounds' entitled words). The intent is worked out from the title's own words, never written by an author; a short
// title is its own intent. Every client reads them: the page draws the intent on a phone and says the rest on a second
// look; the terminal prints the intent of a long row and says the rest on asking ("about 2").
const world = `
  Place green "the green" is room at 0, 0 outdoors.
  Place taproom "the taproom" is room at 1, 0.
  Passage bell "the Bell's door" is door between green and taproom.
  Company party "You" of 1 at green.
  Entity rumour: fact "Something old is under the beeches".
  Person eamon "Eamon" at green { Role "a woodwright". Ancestry human. Peaceable. Pronouns he. }
  Topic eamon_news with eamon "Ask Eamon for any news of the beeches beyond the mill-race" when true once {
    Says "'Rain,' says Eamon.". On discuss { Assert knows(actor, rumour). }
  }
  Goal false.`;
const start = () => Tiny.start(world, { horizon: ['canon'], party: [{ name: 'Oswy', raceId: 'human',
  classId: 'warrior' }] });
const framed = (t: Tiny) => MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);

describe('a row\'s intent', () => {
  it('is its title where that is short enough for one of the four', () => {
    for (const t of ['Go down', 'Pay the toll', 'Wenna: light a torch', 'Talk to a drover\'s boy']) {
      expect(RowDepth.intent(t)).toBe(t);
    }
  });
  it('is worked out from a long title\'s own words, to what it is', () => {
    const cases: [string, string][] = [
      ['Pole Ianto\'s fuel boat down the cut to Porthalen · likely · one try', 'Pole Ianto\'s fuel boat'],
      ['Call the customs clerk out to the reeve, and say what you found before her', 'Call the customs clerk out'],
      ['Look out over the country, as far as the weather lets you', 'Look out over the country'],
      ['Talk to Dai Probert — tell Dai you will get him out', 'Tell Dai you will get him out'],
      ['Feel along the wall in the dark — Wenna goes first', 'Feel along the wall in the dark'],
      ['Gek: the coin on the cord round her neck', 'Ask about the coin on the cord'],
      ['Ask the reeve about the sea-gate at Gatesend', 'Ask about the sea-gate at Gatesend'],
      ['Collect an old miner\'s pinch-bar for Wenna', 'Collect an old miner\'s pinch-bar'],
      ['Take the fiddle down from over the settle', 'Take the fiddle down'],
      ['Tell Owain nobody hangs a man for four head of cattle', 'Tell Owain nobody hangs a man'],
      ['Ask why nobody will take her through the cut', 'Ask why nobody will take her']];
    for (const [title, intent] of cases) { expect([title, RowDepth.intent(title)]).toEqual([title, intent]); }
    for (const [, intent] of cases) { expect(RowDepth.wide(intent)).toBe(false); }
  });
  it('never leaves a word hanging at its end, nor cuts "to" before an act: a title no step brings in stays whole', () => {
    // "Tell Holgar the fuel boat is" would hang; "Ask Dai Probert" would lose what is asked.
    for (const t of ['Tell Holgar nobody hangs a man for four head of cattle at the quay',
      'Ask Dai Probert to join the company of the free men of the marsh']) {
      expect(RowDepth.intent(t)).not.toMatch(/ (is|to|the|of|at)$/);
    }
    const whole = 'Persuade the stubborn old ferryman Ianto Gwyn';
    expect(RowDepth.intent(whole)).toBe(whole);
  });
  it('calls one asked or told by the first of their names, tells of what is told how it stands, and ends a question on its '
    + 'verb (OR-2271: the golden walk\'s three wide intents)', () => {
    const cases: [string, string][] = [
      ['Ask Dai Probert to join the company', 'Ask Dai to join the company'],
      ['Holgar: what the matter is in Porthalen', 'Ask what the matter is'],
      ['Tell Holgar the fuel boat is at the quay', 'Tell Holgar of the fuel boat']];
    for (const [title, intent] of cases) { expect([title, RowDepth.intent(title)]).toEqual([title, intent]); }
    for (const [, intent] of cases) { expect(RowDepth.wide(intent)).toBe(false); }
  });
});

describe('the engine\'s question', () => {
  it('gives every row of the place its depths, the four\'s titles the words the page draws them in', async () => {
    const t = await start(), frame = framed(t);
    const place = MenuTree.question(frame, { kind: 'place' }).place!;
    expect(place.rows.every(r => place.depths?.[r.id])).toBe(true);
    const menu = MenuModel.build(frame, 'here', []);
    const app = { state: { frame: { ...frame, question: { focus: { kind: 'place' }, place } }, open: [] }, menu,
      props: { query: new URLSearchParams() } } as unknown as ReaderApp;
    for (const a of GlanceStage.offered(app) ?? []) {
      const c = GlanceStage.taken(app, a)!;
      expect(place.depths?.[a.choice]?.title).toBe(GlanceStage.label(app, a, c));
    }
  });
  it('gives a coloured row its why, in the grounds\' words, and a talk\'s rows their intents', async () => {
    const t = await (await start()).play('Talk to Eamon'), frame = framed(t);
    const talk = MenuTree.question(frame, { kind: 'talk', with: 't__eamon', page: 0, trading: false }).talk!;
    const news = talk.rows.find(r => r.command?.includes('eamon_news'))!, depth = talk.depths![news.id]!;
    expect(depth.title).toBe(news.label);
    expect(RowDepth.wide(depth.title)).toBe(true);
    expect(RowDepth.wide(depth.intent)).toBe(false);
    const said = t.glance.grounds?.[news.command!]?.find(g => g.aspect === 'knowledge')?.said;
    expect(said).toBeTruthy();
    expect(depth.why).toContainEqual(expect.objectContaining({ aspect: 'knowledge', means: 'to learn', said }));
    expect(RowDepth.look(depth, depth.intent)).toEqual([depth.title, `To learn: ${said}`]);
    // Every client finds it by the command it does too (the terminal lists acts so).
    expect(RowDepths.of({ focus: { kind: 'talk', with: 't__eamon', page: 0, trading: false }, talk })
      .get(news.command!)).toBe(depth);
  });
  it('is printed by the terminal at its intent where its name is long, its title and why on asking', async () => {
    const t = await (await start()).play('Talk to Eamon'), frame = framed(t);
    const question = MenuTree.question(frame, { kind: 'talk', with: 't__eamon', page: 0, trading: false });
    const news = question.talk!.rows.find(r => r.command?.includes('eamon_news'))!;
    const listed: Listed = { id: news.command!, name: news.label, time: 0 };
    const offered = TerminalDepths.deepened({ all: [listed], first: [listed] } as Offered, question);
    expect(offered.first[0]!.intent).toBe(question.talk!.depths![news.id]!.intent);
    expect(offered.first[0]!.look?.[0]).toBe(news.label);
    const out: string[] = [], log = console.log;
    console.log = (s: string) => { out.push(s); };
    try { expect(TerminalDepths.about('about 1', offered.first)).toBe(true); } finally { console.log = log; }
    expect(out[0]).toContain(news.label);
    expect(out.some(l => l.includes('To learn: '))).toBe(true);
  });
  it('is drawn by the page with its title and why on a second look', async () => {
    const t = await (await start()).play('Talk to Eamon'), frame = framed(t);
    const talk = MenuTree.question(frame, { kind: 'talk', with: 't__eamon', page: 0, trading: false }).talk!;
    const news = talk.rows.find(r => r.command?.includes('eamon_news'))!, depth = talk.depths![news.id]!;
    const app = { state: { frame, open: [], keyed: false, cursor: 0 }, menu: MenuModel.build(frame, 'here', []),
      props: { query: new URLSearchParams() }, choose: () => undefined } as unknown as ReaderApp;
    const html = renderToStaticMarkup(createElement(TalkStage.Reply, { choice: news, draw: Act.draw(app),
      leaves: talk.marks[news.id], depth }));
    expect(html).toContain(`title="${RowDepth.look(depth, depth.title).join('\n')}"`);
    expect(html).toContain('To learn: ');
  });
});
