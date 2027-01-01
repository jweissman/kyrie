import { describe, expect, it } from 'bun:test';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { Threads } from '../../src/frame/threads';
import { Tiny } from '../support/tiny';

// Someone's question with more answers to it than a page has rows is turned through like anything said: the
// shrine-keeper asks what is cut on the stones, three guesses, the carvings to think back to and the leave had made
// five of the four (test/one-menu-census, the talk's items past four).
const shrine = `
  Place shrine "the shrine" is room indoors.
  Company party "You" of 1 at shrine.
  Person priest "Anwen" at shrine { Peaceable. }
  Entity asks: fact "She asks what is cut on the stones.".
  Entity look: fact "She will say it to one who has looked.".
  Entity named: fact "What lies under them is named.".
  Riddle rite with priest "Ask Anwen what lies under the stones" when true until knows(actor, named) {
    Asks "'What is cut on them?' says Anwen." teaches asks.
    Answer sun "Say a sun, rising" "'No.'".
    Answer shut "Say a door, drawn shut" rightly "'Yes.'".
    Answer hand "Say an open hand" "'No.'".
    Recall back "Think back to the carvings" by check(actor, lore, dc_fair) "'Then you know.'" otherwise "Nothing comes.".
    Wrong teaches look.
    Solved { Assert knows(actor, named). }
  }
  Goal false.`;
// A healer asks what a plant is called, with more of her last answer still to say, and more to be asked of her.
const plant = shrine.replace(/ {4}Answer shut[^]*?otherwise "Nothing comes."\./, `    Answer shut "Say a door" rightly "'Yes.'".`)
  .replace('Goal false.', ['the well', 'the road', 'the weather'].map((x, i) => `Topic t${i} with priest "Ask Anwen about ${x}"
    when true once { Says "'It is what it is,' says Anwen.". }`).join('\n') + '\n  Goal false.');
describe('a question with more answers than a page has rows', () => {
  it('is four answers to a page, and none past them', async () => {
    const t = await Tiny.start(shrine, { horizon: ['inhabitants', 'services'], unread: true });
    await t.play('Ask Anwen what lies under the stones');
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const page = (n: number) => MenuTree.question(frame, { kind: 'talk', with: 't__priest', page: n, trading: false })
      .talk!.rows.map(r => r.label);
    expect(page(0).map(l => l.split(' · ')[0]!).sort())
      .toEqual(['Say a door, drawn shut', 'Say a sun, rising', 'Say an open hand', 'Think back to the carvings']);
  });
  it('leads the page, and the rest of what was said before it, with a row left for what else can be asked', async () => {
    const t = await Tiny.start(plant, { horizon: ['inhabitants', 'services'], unread: true });
    await t.play('Ask Anwen what lies under the stones');
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const page = (more: object) => MenuTree.question(frame, { kind: 'talk', with: 't__priest', page: 0, trading: false,
      ...more }).talk!.rows.map(r => r.label.split(' · ')[0]!);
    const answers = ['Say a sun, rising', 'Say a door'], turn = expect.stringContaining('Something else…');
    expect(page({ owed: { by: 'Anwen', with: 't__priest', turns: ['\'And mind the step.\''], said: '' } }))
      .toEqual(['Ask Anwen to go on', ...answers, turn]);
    // Said to its end, it leaves a row, and one of the others stands in it.
    expect(page({})).toEqual([...answers, expect.stringMatching(/^Ask about /), turn]);
  });
  // Levan asked his own question once the company had asked him about a bill, and nothing on his page was gold: a
  // player who kept to the gold stood there with the errand's way a page of the place away.
  it('puts no aim\'s gold out: the way on is beside them, in it, and the place\'s row for her bears her own alone', async () => {
    const aim = 'Place lane "the lane" is room outdoors. Passage door "the door" is door between shrine and lane.\n'
      + '  Objective out when not been(party, lane) toward lane "Go out to the lane.".\n  Goal false.';
    const t = await Tiny.start(plant.replace('Goal false.', aim), { horizon: ['inhabitants', 'services'], follow: 'out', unread: true });
    await t.play('Ask Anwen what lies under the stones');
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const { rows, marks } = MenuTree.question(frame, { kind: 'talk', with: 't__priest', page: 0, trading: false }).talk!;
    const gold = rows.filter(r => Threads.colours(marks[r.id]).includes('gold')).map(r => r.label);
    expect([rows.slice(0, 2).map(r => r.label), gold, rows.length]).toEqual([['Say a sun, rising', 'Say a door'],
      ['Take your leave'], 4]);
    expect(Threads.of(frame)).toEqual([]);
  });
  // Three answers and the way on fill the page: a question an aim sent the company to ask waits with the rest, and is
  // on the page again once one of them is given (the ruling on OR-14163's page, 1 January).
  it('keeps the answers together, and has what the company was sent to ask on the page once one is given', async () => {
    const aims = `Place lane "the lane" is room outdoors. Passage door "the door" is door between shrine and lane.
      Entity thin: fact "The cattle are thin.".
      Topic cattle with priest "Ask Anwen about the cattle" when true once {
        Says "'Thin,' says Anwen.". On discuss { Assert knows(actor, thin). } }
      Objective out when not been(party, lane) toward lane "Go out to the lane.".
      Objective herd when not knows(party, thin) toward thin "Find out about the cattle.".`;
    const t = await Tiny.start(shrine.replace(/ {4}Recall back[^\n]*\n/, '').replace('Goal false.', aims),
      { horizon: ['inhabitants', 'services'], follow: 'out', unread: true });
    const page = () => MenuTree.question(MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame),
      { kind: 'talk', with: 't__priest', page: 0, trading: false }).talk!.rows.map(r => r.label.split(' · ')[0]!);
    await t.play('Ask Anwen what lies under the stones');
    expect(page()).toEqual(['Say a sun, rising', 'Say a door, drawn shut', 'Say an open hand', 'Take your leave']);
    await t.play('Say a door, drawn shut');
    expect(page()).toContain('Ask about the cattle');
  });
});
