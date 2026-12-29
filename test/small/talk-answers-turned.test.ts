import { describe, expect, it } from 'bun:test';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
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
  it('is turned through, four rows to a page, and every answer is on one of them', async () => {
    const t = await Tiny.start(shrine, { horizon: ['inhabitants', 'services'] });
    await t.play('Ask Anwen what lies under the stones');
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const page = (n: number) => MenuTree.question(frame, { kind: 'talk', with: 't__priest', page: n, trading: false })
      .talk!.rows.map(r => r.label);
    const pages = [page(0), page(1)];
    expect(pages.map(p => p.length)).toEqual([4, 4]);
    expect(pages.flat().filter(l => /^(Say|Think)/.test(l)).map(l => l.split(' · ')[0]!).sort())
      .toEqual(['Say a door, drawn shut', 'Say a sun, rising', 'Say an open hand', 'Think back to the carvings']);
  });
  it('is the whole page where its answers and the rest of what was said fill it, till one is given', async () => {
    const t = await Tiny.start(plant, { horizon: ['inhabitants', 'services'] });
    await t.play('Ask Anwen what lies under the stones');
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const page = (more: object) => MenuTree.question(frame, { kind: 'talk', with: 't__priest', page: 0, trading: false,
      ...more }).talk!.rows.map(r => r.label.split(' · ')[0]!);
    const answers = ['Say a sun, rising', 'Say a door'], leave = 'Take your leave';
    expect(page({ owed: { by: 'Anwen', with: 't__priest', turns: ['\'And mind the step.\''], said: '' } }))
      .toEqual(['Ask Anwen to go on', ...answers, leave]);
    // Said to its end, it leaves a row, and there is something else to ask.
    expect(page({})).toEqual([...answers, leave, expect.stringContaining('Something else…')]);
  });
});
