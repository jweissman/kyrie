import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner, type Said } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { Terminal } from '../../src/cli/terminal';
import { QuestionAsked } from '../../src/frame/question-asked';
import { LensQuestion } from '../../src/frame/lens-question';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';

// OR-8960 (AGENTS.md: one projection): a lens of more than four is the engine's question (LensQuestion,
// Question.lenses), every page at most four rows, More… among them, and the page plays its pages; the terminal and the
// runner had listed its acts flat. Now each lists the page the question asks, in its words and order, and its More…
// turns to the next page as the page's does. On a fragment: a yard with six people in it, the people lens six talks.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  ${['Wat', 'Ann', 'Bob', 'Cid', 'Dee', 'Eda'].map(n => `Person ${n.toLowerCase()} "${n}" at yard { Role "a neighbour". Ancestry human. Peaceable. Pronouns he. }
  Topic w${n.toLowerCase()} with ${n.toLowerCase()} "Ask ${n} about the weather" when true { Says "'Rain by noon,' says ${n}.". }`).join('\n  ')}
  Goal false.`;
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
const start = () => Tiny.start(yard, { horizon: ['inhabitants'] });
// The question's pages of the people lens, as the page plays them: the first, and each More… turns to.
const pages = (t: Awaited<ReturnType<typeof start>>) => {
  const screen = ScreenModel.build(t.campaign), leaf = Narrator.leaf(t.campaign, screen);
  const asked = QuestionAsked.settle(t.session, { screen, leaf }).lenses?.people;
  return { asked: asked!, screen, leaf };
};
describe('a lens of more than four, by the terminal and the runner', () => {
  it('is its question\'s pages, at most four rows each, More… turning to the next, as the page plays it', async () => {
    const t = await start(), { asked, screen, leaf } = pages(t);
    const first = LensQuestion.shown(asked)!, more = LensQuestion.moreId('people');
    expect(first.rows.length).toBeLessThanOrEqual(4);
    expect(first.rows.at(-1)?.id).toBe(more);
    const second = LensQuestion.shown(asked, first.to[more])!;
    // The runner: the first page, in the question's words, its More… a row that turns the lens; taken, the next page.
    const r = new Runner(t.session), lens = said(await r.ask(JSON.stringify({ lens: 'people' })));
    expect(lens.offer.primary.map(o => o.label)).toEqual(first.rows.map(x => x.label));
    expect(lens.offer.primary.at(-1)?.turns).toEqual({ lens: 'people', page: first.to[more]! });
    const next = said(await r.ask(JSON.stringify({ act: more })));
    expect(next.offer.primary.map(o => o.label)).toEqual(second.rows.map(x => x.label));
    // Every act of the lens on a page or in the rest, each done by its command; no time passes by turning it.
    expect(next.offer.primary.filter(o => !o.turns).every(o => /^talk_to\(/.test(RunnerOffer.act(o)))).toBe(true);
    // The terminal: the same first page, and the same second where its More… is chosen (Listed.turns).
    const question = QuestionAsked.settle(t.session, { screen, leaf });
    const o = Terminal.foreground(t.session, leaf.glance, screen, { question, lens: 'people' });
    expect(o.first.map(c => c.name)).toEqual(first.rows.map(x => x.label));
    const turning = o.first.at(-1)!;
    expect(turning.turns).toBe(first.to[more]);
    const o2 = Terminal.foreground(t.session, leaf.glance, screen, { question, lens: 'people', lensAt: turning.turns! });
    expect(o2.first.map(c => c.name)).toEqual(second.rows.map(x => x.label));
    // Every talk of the lens reached by the terminal: on its page or in its rest, never lost.
    const reached = new Set([...o.first, ...o.rest ?? []].map(c => c.id));
    expect(['wat', 'ann', 'bob', 'cid', 'dee', 'eda'].every(p => [...reached].some(id => id.includes(p)))).toBe(true);
  });
  // The lenses are the resting menu's, asked wherever the place is, whether or not its four are (OR-9021): at the
  // corn-store, the four not asked, the page had drawn no lens (the safe zone, the spatial journey).
  it('is asked at the place though its four are not', async () => {
    const t = await start(), { screen, leaf } = pages(t);
    const unoffered = { ...leaf, glance: { ...leaf.glance!, offer: undefined } };
    const question = QuestionAsked.settle(t.session, { screen, leaf: unoffered });
    expect([question.focus.kind, !!question.place, Object.keys(question.lenses ?? {}).includes('people')])
      .toEqual(['place', false, true]);
  });
});
